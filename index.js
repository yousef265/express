// Part1:NodeInternals(3Grades):
// **********************

// 1. What is the Node.js Event Loop?

// The Event Loop is the mechanism that allows Node.js to handle multiple operations without blocking the main thread. It checks if there are completed asynchronous operations and executes their callbacks when the Call Stack is empty. This helps Node.js handle many requests efficiently.

// 2. What is Libuv and What Role Does It Play in Node.js?

// Libuv is a library that works behind the scenes in Node.js. It provides the Event Loop, handles asynchronous I/O operations, and manages the Thread Pool. It helps Node.js perform tasks like file system operations without blocking the main thread.

// 3. How Does Node.js Handle Asynchronous Operations Under the Hood?

// When Node.js starts an asynchronous operation, it delegates the task to the operating system or Libuv, depending on the operation. Meanwhile, it continues executing other code instead of waiting. When the operation finishes, its callback is scheduled to run through the Event Loop.

// 4. What is the Difference Between the Call Stack, Event Queue, and Event Loop in Node.js?

// Call Stack: Keeps track of the functions currently being executed. JavaScript code runs here.
// Event Queue: Holds callbacks that are waiting to be executed after their asynchronous operations are completed.
// Event Loop: Checks whether the Call Stack is empty and moves eligible callbacks for execution.

// Together, they allow Node.js to handle asynchronous operations efficiently.

// 5. What is the Node.js Thread Pool and How to Set the Thread Pool Size?

// The Thread Pool is a group of background threads managed by Libuv. It handles certain operations, such as file system tasks, DNS lookup, and some cryptographic operations, so they don't block the main thread.

// By default, the Thread Pool has 4 threads. We can change its size using the `UV_THREADPOOL_SIZE` environment variable before starting Node.js.

// Example:

// bash
// UV_THREADPOOL_SIZE=8 node app.js
//

// On Windows CMD:

// cmd
// set UV_THREADPOOL_SIZE=8 && node app.js
//

// 6. How Does Node.js Handle Blocking and Non-Blocking Code Execution?

// Blocking code stops the main thread from executing other tasks until the current operation finishes. This can affect the performance of the application.

// Non-blocking code allows Node.js to continue executing other tasks while waiting for an operation to complete. For example, using `fs.readFile()` is non-blocking, while `fs.readFileSync()` is blocking.

// **********************
// Part2: SimpleCRUDOperationsUsingExpress.js:
// **********************
import express from "express";
import fs from "node:fs";

const app = express();
const port = 5000;

app.use(express.json());

const filePath = "./Data/users.json";

// Read users from JSON file
const getUsers = () => {
    return JSON.parse(fs.readFileSync(filePath, "utf-8"));
};

// Save users to JSON file
const saveUsers = (users) => {
    fs.writeFileSync(filePath, JSON.stringify(users, null, 2));
};

// 1. Add new user
app.post("/user", (req, res) => {
    const { name, email, age } = req.body;

    if (!name || !email || age === undefined) {
        return res.status(400).json({
            message: "All fields are required",
        });
    }

    const users = getUsers();

    const existedUser = users.find((user) => user.email === email);

    if (existedUser) {
        return res.status(409).json({
            message: "User already exists",
        });
    }

    const newUser = {
        id: users.length > 0 ? Math.max(...users.map((user) => user.id)) + 1 : 1,
        name,
        email,
        age,
    };

    users.push(newUser);
    saveUsers(users);

    return res.status(201).json({
        message: "User created successfully",
        user: newUser,
    });
});

// 2. Update user by ID
app.patch("/user/:id", (req, res) => {
    const id = Number(req.params.id);
    const { name, email, age } = req.body;

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid URL ID",
        });
    }

    const users = getUsers();

    const userIndex = users.findIndex((user) => user.id === id);

    if (userIndex === -1) {
        return res.status(404).json({
            message: "User not found",
        });
    }

    if (email && users.some((user) => user.email === email && user.id !== id)) {
        return res.status(409).json({
            message: "Email already exists",
        });
    }

    const updatedUser = {
        ...users[userIndex],
        ...(name !== undefined && { name }),
        ...(email !== undefined && { email }),
        ...(age !== undefined && { age }),
    };

    users[userIndex] = updatedUser;
    saveUsers(users);

    return res.json({
        message: "User updated successfully",
        user: updatedUser,
    });
});

// 3. Delete user by ID
app.delete("/user/:id", (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid URL ID",
        });
    }

    const users = getUsers();

    const userIndex = users.findIndex((user) => user.id === id);

    if (userIndex === -1) {
        return res.status(404).json({
            message: "User not found",
        });
    }

    users.splice(userIndex, 1);
    saveUsers(users);

    return res.json({
        message: "User deleted successfully",
    });
});

// 4. Get users by name
app.get("/user/getByName", (req, res) => {
    const { name } = req.query;

    if (!name) {
        return res.status(400).json({
            message: "Name is required",
        });
    }

    const users = getUsers();

    const filteredUsers = users.filter((user) => user.name.toLowerCase() === name.toLowerCase());

    if (filteredUsers.length === 0) {
        return res.status(404).json({
            message: "No users found",
        });
    }

    return res.json(filteredUsers);
});

// 5. Get all users
app.get("/user", (req, res) => {
    return res.json(getUsers());
});

// 6. Filter users by minimum age
app.get("/user/filter", (req, res) => {
    const minAge = Number(req.query.minAge);

    if (req.query.minAge === undefined || req.query.minAge.trim() === "" || !Number.isFinite(minAge) || minAge < 0) {
        return res.status(400).json({
            message: "Invalid minimum age",
        });
    }

    const users = getUsers();

    const filteredUsers = users.filter((user) => user.age >= minAge);

    if (filteredUsers.length === 0) {
        return res.status(404).json({
            message: "No users found",
        });
    }

    return res.json(filteredUsers);
});

// 7. Get user by ID
app.get("/user/:id", (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid URL ID",
        });
    }

    const users = getUsers();

    const singleUser = users.find((user) => user.id === id);

    if (!singleUser) {
        return res.status(404).json({
            message: "User not found",
        });
    }

    return res.json(singleUser);
});

// Handle invalid routes
app.use((req, res) => {
    return res.status(404).json({
        message: "Invalid URL",
    });
});

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});
