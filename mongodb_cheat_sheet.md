# MongoDB Cheat Sheet

MongoDB is a NoSQL document database that stores data in flexible, JSON-like documents (BSON). This cheat sheet covers essential **CRUD operations**, **query/update operators**, **aggregation**, and a **complete Node.js driver example**.

---

## 1. Database & Collection Commands (`mongosh`)

| Command | Description |
| :--- | :--- |
| `show dbs` | Lists all databases. |
| `use myDatabase` | Switches to (or creates) `myDatabase`. |
| `db.dropDatabase()` | Deletes the current database. |
| `show collections` | Lists all collections in the current database. |
| `db.createCollection("users")` | Explicitly creates a collection. |
| `db.users.drop()` | Deletes the `users` collection. |

---

## 2. CRUD Operations

| Operation | Method | Example |
| :--- | :--- | :--- |
| **Create** | `insertOne(doc)` | `db.users.insertOne({ name: "Alice", age: 25 })` |
| **Create** | `insertMany(docs)` | `db.users.insertMany([{ name: "Bob" }, { name: "Eve" }])` |
| **Read** | `find(filter, proj)` | `db.users.find({ age: { $gt: 20 } })` |
| **Read** | `findOne(filter)` | `db.users.findOne({ name: "Alice" })` |
| **Update** | `updateOne(filter, update)` | `db.users.updateOne({ name: "Alice" }, { $set: { age: 26 } })` |
| **Update** | `updateMany(filter, update)` | `db.users.updateMany({ active: false }, { $set: { status: "archived" } })` |
| **Delete** | `deleteOne(filter)` | `db.users.deleteOne({ name: "Bob" })` |
| **Delete** | `deleteMany(filter)` | `db.users.deleteMany({ age: { $lt: 18 } })` |

---

## 3. Common Query Operators

| Operator | Meaning | Example |
| :--- | :--- | :--- |
| `$eq` / `$ne` | Equal / Not equal | `{ status: { $ne: "deleted" } }` |
| `$gt` / `$gte` | Greater than / Greater than or equal | `{ age: { $gte: 18 } }` |
| `$lt` / `$lte` | Less than / Less than or equal | `{ price: { $lt: 100 } }` |
| `$in` / `$nin` | Matches any / none in an array | `{ role: { $in: ["admin", "editor"] } }` |
| `$and` / `$or` | Logical AND / OR | `{ $or: [{ age: { $lt: 18 } }, { age: { $gt: 65 } }] }` |
| `$exists` | Checks if a field exists | `{ phone: { $exists: true } }` |
| `$regex` | Pattern matching (Regex) | `{ name: { $regex: "^A", $options: "i" } }` |

---

## 4. Common Update Operators

| Operator | Description | Example |
| :--- | :--- | :--- |
| `$set` | Sets or updates a field's value | `{ $set: { email: "new@example.com" } }` |
| `$unset` | Removes a field from the document | `{ $unset: { tempToken: "" } }` |
| `$inc` | Increments (or decrements) a numeric field | `{ $inc: { views: 1, stock: -1 } }` |
| `$push` | Appends a value to an array | `{ $push: { tags: "nodejs" } }` |
| `$pull` | Removes matching values from an array | `{ $pull: { tags: "deprecated" } }` |
| `$addToSet` | Adds to an array only if not already present | `{ $addToSet: { roles: "admin" } }` |

---

## 5. Cursor Modifiers & Aggregation Stages

* **Cursor Modifiers (Chained on `.find()`)**:
  * `.sort({ age: -1 })` — Sorts descending (`-1`) or ascending (`1`).
  * `.limit(10)` — Limits the number of returned documents.
  * `.skip(20)` — Skips documents (useful for pagination).
  * `.countDocuments(filter)` — Counts matching documents.
* **Key Aggregation Pipeline Stages (`.aggregate([...])`)**:
  * `$match` — Filters documents (like `find`).
  * `$group` — Groups documents by a key and calculates sums/averages (`$sum`, `$avg`, `$count`).
  * `$project` — Reshapes documents (include/exclude/rename fields).
  * `$sort` / `$limit` / `$skip` — Sorts and paginates results.
  * `$lookup` — Performs a left outer join with another collection.

---

## 6. Complete Single-File Node.js Example

Install the official MongoDB driver:

```bash
npm install mongodb
```

Save this as `mongodb-examples.js` and run it with `node mongodb-examples.js` (make sure MongoDB is running locally or replace `URI` with your MongoDB Atlas connection string).

```javascript
// mongodb-examples.js
// Run with: node mongodb-examples.js

const { MongoClient, ObjectId } = require('mongodb');

// Replace with your MongoDB Atlas URI or local connection string
const URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017';
const client = new MongoClient(URI);

async function runMongoExamples() {
  try {
    // 1. CONNECT TO THE DATABASE
    await client.connect();
    console.log('1. Connected to MongoDB.');

    const db = client.db('cheatSheetDB');
    const users = db.collection('users');

    // Clean up collection from previous runs
    await users.deleteMany({});

    // 2. CREATE (insertOne & insertMany)
    const singleInsert = await users.insertOne({
      name: 'Alice',
      age: 28,
      role: 'admin',
      tags: ['node', 'mongodb']
    });
    console.log('2a. Inserted 1 document with ID:', singleInsert.insertedId);

    await users.insertMany([
      { name: 'Bob', age: 22, role: 'user', tags: ['javascript'] },
      { name: 'Charlie', age: 35, role: 'user', tags: ['node', 'express'] },
      { name: 'Diana', age: 30, role: 'admin', tags: ['mongodb'] }
    ]);
    console.log('2b. Inserted multiple documents.');

    // 3. READ (findOne & find with Operators, Sorting, and Projection)
    const alice = await users.findOne({ _id: new ObjectId(singleInsert.insertedId) });
    console.log('3a. Found by ID:', alice.name);

    // Find users aged >= 25, sorted by age descending, returning only name and age
    const seniorUsers = await users
      .find({ age: { $gte: 25 } }, { projection: { _id: 0, name: 1, age: 1 } })
      .sort({ age: -1 })
      .limit(5)
      .toArray();
    console.log('3b. Users aged >= 25:', seniorUsers);

    // 4. UPDATE (updateOne & updateMany with Operators)
    // Increment Bob's age by 1 and add 'mongodb' to his tags array if not present
    await users.updateOne(
      { name: 'Bob' },
      {
        $inc: { age: 1 },
        $addToSet: { tags: 'mongodb' }
      }
    );
    console.log('4. Updated Bob.');

    // 5. AGGREGATION PIPELINE
    // Group users by role, count them, and calculate the average age per role
    const roleStats = await users.aggregate([
      {
        $group: {
          _id: '$role',
          totalUsers: { $sum: 1 },
          avgAge: { $avg: '$age' }
        }
      },
      { $sort: { totalUsers: -1 } }
    ]).toArray();
    console.log('5. Aggregation (Role Stats):', roleStats);

    // 6. INDEXING (Improves query performance)
    // Create a unique index on the 'name' field
    await users.createIndex({ name: 1 }, { unique: true });
    console.log('6. Created unique index on name.');

    // 7. DELETE (deleteOne)
    const deleteResult = await users.deleteOne({ name: 'Charlie' });
    console.log('7. Deleted count:', deleteResult.deletedCount);

  } catch (err) {
    console.error('MongoDB error:', err.message);
  } finally {
    // 8. ALWAYS CLOSE THE CONNECTION WHEN DONE
    await client.close();
    console.log('8. Connection closed.');
  }
}

runMongoExamples();
```