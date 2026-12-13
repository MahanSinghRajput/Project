// Service: all database work and business rules live here
const Book = require('../models/Book');
const Issue = require('../models/Issue');

const FINE_PER_DAY = 10;
const ONE_DAY = 24 * 60 * 60 * 1000; // milliseconds in one day

// ---------- Books ----------
async function createBook(body = {}) {
  const { title, author, category, totalCopies } = body;
  // A new book has all its copies available
  return Book.create({ title, author, category, totalCopies, availableCopies: totalCopies });
}

async function getBooks(category) {
  const filter = category ? { category } : {};
  return Book.find(filter);
}

// ---------- Issues ----------
async function createIssue({ book: bookId, memberId, memberName, dueDate }) {
  // (a) book must exist
  const book = await Book.findById(bookId);
  if (!book) return { status: 404, message: 'Book not found' };

  // (b) a copy must be free
  if (book.availableCopies <= 0) return { status: 409, message: 'No copies available' };

  // (c) same member cannot hold the same book twice
  const alreadyHas = await Issue.findOne({ book: bookId, memberId, status: 'issued' });
  if (alreadyHas) return { status: 409, message: 'Member already holds this book' };

  // If memberId etc. is wrong, this line throws ValidationError (-> 400)
  const issue = await Issue.create({ book: bookId, memberId, memberName, dueDate });

  // (d) one copy less on the shelf
  book.availableCopies -= 1;
  await book.save();

  return { status: 201, message: 'Book issued', data: issue };
}

async function getIssues(query) {
  const { status, memberId, overdue } = query;
  const page = Math.max(parseInt(query.page) || 1, 1);
  const limit = Math.max(parseInt(query.limit) || 5, 1);

  const filter = {};
  if (status) filter.status = status;
  if (memberId) filter.memberId = memberId;
  if (overdue === 'true') {
    filter.status = 'issued';
    filter.dueDate = { $lt: new Date() };
  }

  const items = await Issue.find(filter)
    .sort({ dueDate: 1 }) // earliest first
    .skip((page - 1) * limit)
    .limit(limit);
  const total = await Issue.countDocuments(filter);

  return { status: 200, data: { items, page, limit, total, totalPages: Math.ceil(total / limit) } };
}

async function getStats() {
  const stats = await Issue.aggregate([
    // join every issue with its book, to know the category
    { $lookup: { from: 'books', localField: 'book', foreignField: '_id', as: 'bookInfo' } },
    { $unwind: '$bookInfo' },
    {
      $group: {
        _id: '$bookInfo.category',
        totalIssues: { $sum: 1 },
        stillIssued: { $sum: { $cond: [{ $eq: ['$status', 'issued'] }, 1, 0] } },
        totalFine: { $sum: '$fine' },
      },
    },
    { $sort: { totalIssues: -1 } },
    { $project: { _id: 0, category: '$_id', totalIssues: 1, stillIssued: 1, totalFine: 1 } },
  ]);
  return { status: 200, data: stats };
}

async function getIssueById(id) {
  const issue = await Issue.findById(id).populate('book', 'title author');
  if (!issue) return { status: 404, message: 'Issue not found' };
  return { status: 200, data: issue };
}

async function returnIssue(id) {
  const issue = await Issue.findById(id);
  if (!issue) return { status: 404, message: 'Issue not found' };
  // (f) cannot return twice
  if (issue.status === 'returned') return { status: 400, message: 'Book already returned' };

  // (e) mark returned and calculate fine for each FULL late day
  const now = new Date();
  const lateDays = Math.max(Math.floor((now - issue.dueDate) / ONE_DAY), 0);
  issue.returnDate = now;
  issue.status = 'returned';
  issue.fine = lateDays * FINE_PER_DAY;
  await issue.save();

  // put the copy back on the shelf
  await Book.findByIdAndUpdate(issue.book, { $inc: { availableCopies: 1 } });

  return { status: 200, message: 'Book returned', data: issue };
}

module.exports = {
  createBook,
  getBooks,
  createIssue,
  getIssues,
  getStats,
  getIssueById,
  returnIssue,
};
