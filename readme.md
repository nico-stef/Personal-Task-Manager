# Personal Task Manager - Starter Template

Welcome to the Personal Task Manager experiment! This template provides the foundational structure for a lightweight web application. Your goal is to build out the authentication and CRUD (Create, Read, Update, Delete) logic for the tasks.

## The Rules
* **Time Limit:** You have exactly **4 hours** to complete the task.
* **Objective:** Implement User Authentication (Login/Register) and Task Management (Add, View, Edit, Delete tasks).
* **Data Storage:** Read and write your data to the `data/tasks.json` file. No external database is required.
* **Allowed Resources:** Official documentation (MDN, Express docs) and Stack Overflow. 

---

##  Prerequisites
Before you begin, ensure you have the following installed on your machine:
* [Node.js](https://nodejs.org/) (which includes npm)
* A code editor like Visual Studio Code

---

##  How to Start the Application

### 1. Install Dependencies
Open your terminal, navigate to the root folder of this project (`task-manager-template`), and run the following command to install Express:
``bash
npm install

---

### 2. Run the Project
Once the installation is complete, start the Node.js server by running:
``bash
npm start

Note: This command runs node server.js. If you prefer your server to auto-restart when you save files, you can install and run nodemon instead.

---

### 3. Open the Frontend

If the server starts successfully, your terminal will display: Server is running on http://localhost:3000.

Open your web browser and navigate to:
http://localhost:3000

You should see the basic UI for the Task Manager.

---

## Project Structure

Here is where you need to write your code:

`server.js` - Backend: Write your Express API routes for authentication and handling tasks here.

`public/app.js` - Frontend Logic: Write your JavaScript fetch() calls to connect the HTML UI to your backend API.

`public/index.html` - Frontend UI: The basic layout is provided using Bootstrap. You will need to add the input forms and buttons.

`data/tasks.json` - Database: Your backend should read from and write to this file. It is currently initialized as an empty array [].

Feel free to add or change any file in the app.

Good luck, and happy coding!