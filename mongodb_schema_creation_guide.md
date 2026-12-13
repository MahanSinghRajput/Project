# MongoDB Schema Creation Guide

In MongoDB, there are two main ways to define and enforce a schema:
1. **Mongoose** (Application-level ODM — recommended for most Node.js backends).
2. **Native MongoDB `$jsonSchema`** (Database-level validation — enforced directly by MongoDB).

---

## Mongoose vs. Native `$jsonSchema`

| Feature | Mongoose Schema | Native `$jsonSchema` |
| :--- | :--- | :--- |
| **Where validation runs** | Node.js application layer | MongoDB database server |
| **Defaults, hooks & methods** | Built-in (`default`, `pre`/`post` middleware, virtuals) | Not supported |
| **Relationships (`populate`)** | Built-in via `ref` + `.populate()` | Manual via `$lookup` aggregation |
| **Protection from direct DB writes** | No (only validates writes going through Mongoose) | Yes (enforced across all clients and `mongosh`) |

---

## 1. Using Mongoose (Recommended for Node.js)

Install Mongoose:
```bash
npm install mongoose
```

Save this as `user-schema.js` and run it with `node user-schema.js`.

```javascript
// user-schema.js
// Run with: node user-schema.js

const mongoose = require('mongoose');

// 1. DEFINE THE SCHEMA
const userSchema = new mongoose.Schema(
  {
    // Basic field with validation & string modifiers
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,          // Creates a unique index in MongoDB
      trim: true,            // Removes leading/trailing whitespace
      minlength: 3,
      maxlength: 30
    },

    // Field with regex validation and lowercase conversion
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email']
    },

    // Number with min/max bounds
    age: {
      type: Number,
      min: [13, 'Must be at least 13 years old'],
      max: 120
    },

    // Enum restricts values to a fixed set; default sets a fallback
    role: {
      type: String,
      enum: ['user', 'admin', 'moderator'],
      default: 'user'
    },

    // Array of strings
    skills: {
      type: [String],
      default: []
    },

    // Embedded / Nested object
    address: {
      city: String,
      country: { type: String, default: 'India' }
    },

    // Reference to another collection (like a foreign key)
    posts: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Post' // Must match the target model name
      }
    ],

    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    // Automatically adds `createdAt` and `updatedAt` fields
    timestamps: true
  }
);

// 2. COMPILE SCHEMA INTO A MODEL
// 'User' maps automatically to the plural, lowercase 'users' collection in MongoDB
const User = mongoose.model('User', userSchema);

// 3. USAGE EXAMPLE
async function run() {
  await mongoose.connect('mongodb://127.0.0.1:27017/myAppDB');

  try {
    // Creates and validates the document against the schema before saving
    const newUser = await User.create({
      username: 'dev_user',
      email: 'DEV@EXAMPLE.COM', // Automatically saved as 'dev@example.com'
      age: 24,
      skills: ['Node.js', 'MongoDB'],
      address: { city: 'Delhi' }
    });

    console.log('User saved:', newUser);
  } catch (err) {
    // Catches validation errors (missing required fields, invalid enum, etc.)
    console.error('Validation error:', err.message);
  } finally {
    await mongoose.disconnect();
  }
}

run();
```

---

## 2. Native MongoDB Schema (`$jsonSchema` Validation)

Install the official MongoDB driver:
```bash
npm install mongodb
```

Save this as `native-schema.js` and run it with `node native-schema.js`.

```javascript
// native-schema.js
// Run with: node native-schema.js

const { MongoClient } = require('mongodb');

async function createNativeSchema() {
  const client = new MongoClient('mongodb://127.0.0.1:27017');

  try {
    await client.connect();
    const db = client.db('myAppDB');

    // Create a collection with database-level schema validation
    await db.createCollection('products', {
      validator: {
        $jsonSchema: {
          bsonType: 'object',
          required: ['name', 'price'], // Mandatory fields
          properties: {
            name: {
              bsonType: 'string',
              description: 'Product name must be a string and is required'
            },
            price: {
              bsonType: ['double', 'int'],
              minimum: 0,
              description: 'Price must be a non-negative number'
            },
            inStock: {
              bsonType: 'bool',
              description: 'Must be a boolean'
            }
          }
        }
      },
      validationLevel: 'strict', // Validate all inserts and updates
      validationAction: 'error'  // Reject invalid documents (use 'warn' to only log)
    });

    console.log('Collection created with JSON Schema validation.');
  } finally {
    await client.close();
  }
}

createNativeSchema();
```