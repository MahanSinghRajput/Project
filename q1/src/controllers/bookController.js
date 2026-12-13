// Controller: takes the request, calls the service, sends the response
const service = require('../services/issueService');

exports.createBook = async (req, res, next) => {
  try {
    const book = await service.createBook(req.body);
    res.status(201).json({ success: true, message: 'Book created', data: book });
  } catch (err) {
    next(err); // errorHandler will deal with it
  }
};

exports.getBooks = async (req, res, next) => {
  try {
    const books = await service.getBooks(req.query.category);
    res.status(200).json({ success: true, message: 'OK', data: books });
  } catch (err) {
    next(err);
  }
};
