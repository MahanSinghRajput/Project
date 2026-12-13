//1. Variables & Data Types
// Declarations
const PI = 3.14;       // Block-scoped, cannot be reassigned (preferred default)
let count = 0;         // Block-scoped, can be reassigned
var legacy = "old";    // Function-scoped, hoisted (avoid in modern JS)

// Primitive Types
const str = "Hello";            // String
const num = 42;                 // Number (integers & floats)
const big = 9007199254740991n;  // BigInt
const bool = true;              // Boolean
const empty = null;             // Null (intentional absence of value)
let notDefined;                 // Undefined (unassigned)
const sym = Symbol("id");       // Symbol (unique identifier)

// Reference Types
const obj = { key: "value" };   // Object
const arr = [1, 2, 3];          // Array
const fn = () => {};            // Function

//2. Operators & Shortcuts
// Equality
5 === "5"   // false (strict: checks value & type — always prefer this)
5 == "5"    // true  (loose: coerces types)
5 !== "5"   // true

// Logical & Nullish
const a = input || "default";   // Fallback if falsy (0, "", null, undefined, NaN, false)
const b = input ?? "default";   // Nullish coalescing: fallback ONLY if null or undefined
const c = user?.profile?.name;  // Optional chaining: returns undefined instead of throwing

// Ternary
const status = age >= 18 ? "Adult" : "Minor";

// Spread & Rest
const combined = [...arr1, ...arr2];           // Spread array
const cloned = { ...obj1, updated: true };     // Shallow clone & override object
function sum(...nums) { return nums; }         // Rest parameter collects args into array

//3. Control Flow & Loops
// Conditionals
if (score >= 90) {
  grade = "A";
} else if (score >= 80) {
  grade = "B";
} else {
  grade = "C";
}

switch (role) {
  case "admin": console.log("Full access"); break;
  case "user":  console.log("Limited access"); break;
  default:      console.log("Guest");
}

// Loops
for (let i = 0; i < 5; i++) { /* standard loop */ }
for (const item of arr) { /* iterates values (arrays, strings, Maps, Sets) */ }
for (const key in obj) { /* iterates enumerable keys of an object */ }
while (condition) { /* runs while true */ }

//4. Functions
// Function Declaration (hoisted)
function add(a, b = 0) {
  return a + b;
}

// Function Expression
const subtract = function (a, b) {
  return a - b;
};

// Arrow Function (lexical `this`, implicit return for single expressions)
const multiply = (a, b) => a * b;
const square = x => x * x;
const makeObj = id => ({ id }); // Wrap object literal in parentheses

//5. Arrays & Essential Methods
const nums = [1, 2, 3, 4, 5];

// Non-mutating (returns new array/value)
nums.map(n => n * 2);                    // [2, 4, 6, 8, 10]
nums.filter(n => n % 2 === 0);           // [2, 4]
nums.reduce((acc, n) => acc + n, 0);     // 15
nums.find(n => n > 3);                   // 4 (first match)
nums.some(n => n > 4);                   // true (at least one)
nums.every(n => n > 0);                  // true (all match)
nums.includes(3);                        // true
nums.slice(1, 3);                        // [2, 3] (end index exclusive)
nums.toSorted((a, b) => b - a);          // [5, 4, 3, 2, 1] (ES2023 non-mutating sort)

// Mutating (modifies original array)
nums.push(6);        // Add to end
nums.pop();          // Remove from end
nums.unshift(0);     // Add to start
nums.shift();        // Remove from start
nums.splice(1, 2);   // Remove 2 items starting at index 1

//6. Objects, Destructuring & Collections
const user = { id: 1, name: "Ava", role: "dev" };

// Destructuring
const { name, role: jobTitle, active = true } = user;
const [first, second, ...others] = [10, 20, 30, 40];

// Object Static Methods
Object.keys(user);      // ["id", "name", "role"]
Object.values(user);    // [1, "Ava", "dev"]
Object.entries(user);   // [["id", 1], ["name", "Ava"], ["role", "dev"]]
Object.freeze(user);    // Prevents adding/modifying/deleting properties

// Map & Set
const map = new Map([["a", 1], ["b", 2]]);
map.set("c", 3);
map.get("a"); // 1

const set = new Set([1, 2, 2, 3]); // {1, 2, 3} (unique values only)
set.has(2); // true

//7. Strings & Template Literals
const name = "Sam";
const msg = `Hello, ${name}!`; // Template literal (supports multi-line & expressions)

"  JavaScript  ".trim();          // "JavaScript"
"hello".toUpperCase();            // "HELLO"
"a,b,c".split(",");               // ["a", "b", "c"]
"hello world".includes("world");  // true
"hello".replace("l", "x");        // "hexlo" (use replaceAll for all matches)
"5".padStart(3, "0");             // "005"


// 8. Asynchronous JavaScript
// Creating a Promise
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

// Async / Await (preferred)
async function fetchUser(id) {
  try {
    const res = await fetch(`https://api.example.com/users/${id}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data;
  } catch (err) {
    console.error("Failed:", err.message);
  }
}

// Parallel Execution
const [users, posts] = await Promise.all([fetch("/users"), fetch("/posts")]);
// Promise.allSettled() waits for all even if some reject
// Promise.race() resolves/rejects with the first settled promise


// 9. DOM
// Selecting Elements
const btn = document.querySelector("#submit-btn");
const items = document.querySelectorAll(".list-item"); // Returns NodeList

// Modifying Content & Styles
btn.textContent = "Save";
btn.classList.add("active");     // Also: .remove(), .toggle()
btn.setAttribute("disabled", "true");

// Creating & Appending
const li = document.createElement("li");
li.textContent = "New Item";
document.querySelector("ul").appendChild(li);

// Event Listeners
btn.addEventListener("click", event => {
  event.preventDefault();
  console.log("Clicked:", event.target);
});


// 10.Error Handling
try {
  JSON.parse("invalid json");
} catch (err) {
  console.error(err.name, err.message);
} finally {
  // Always runs, error or not
}

// ES Modules (export)
export const API_URL = "https://api.example.com";
export default function init() { /* default export */ }

// ES Modules (import)
import init, { API_URL as url } from "./config.js";