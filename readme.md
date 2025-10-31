Advanced Fitness Tracker API
You are expected to deploy a secure, robust backend API that manages a personal fitness tracker platform with multiple endpoints. Complete all the deployment tasks below and ensure your solution meets the stated requirements.

Task 1: Add a new workout entry (POST)
Objective: Deploy an API that allows authenticated users to log a new workout.

Endpoint: POST /api/workouts

Instructions:

Accept date, exercise, duration (in minutes), caloriesBurned, and optional notes in the request body.
Automatically generate a unique id for each workout.
Store the workout in data/workouts.json.
Only authenticated users can submit workouts (use a simple API key in headers or JWT token).
Validate that date, exercise, and duration are provided.
Reject duplicate workouts with the same exercise and date for the same user.
Expected output: The newly added workout appears in the workout log without page reload. API returns meaningful error messages for invalid requests.

Task 2: Get all workouts with filtering (GET)
Objective: Deploy an API that returns all workouts with optional filtering and sorting.

Endpoint: GET /api/workouts

Instructions:

Read all workout entries from workouts.json.

Accept optional query parameters:

exercise – filter by exercise type
date – filter by specific date
sort – sort by duration or caloriesBurned in ascending or descending order
Return results as a JSON array.

Handle missing or corrupted files gracefully.

Ensure proper CORS headers for frontend integration.

Expected output: The webpage dynamically displays filtered/sorted workouts based on query parameters. Returns an empty array if no matches exist.

Task 3: Update an existing workout (PUT)
Objective: Allow users to update a previously logged workout.

Endpoint: PUT /api/workouts/:id

Instructions:

Accept duration, caloriesBurned, notes, or exercise in the request body.
Validate that the workout exists before updating.
Only the user who submitted the workout can update it.
Keep id and date unchanged.
Return meaningful error messages for invalid workout IDs, unauthorized users, or invalid data.
Expected output: Updated workout data reflects correctly in GET requests. Changes are persisted in workouts.json.

Task 4: Delete a workout (DELETE)
Objective: Allow users or admins to delete workout entries.

Endpoint: DELETE /api/workouts/:id

Instructions:

Only the user who submitted the workout or an admin can delete it.
Validate that the workout exists before deletion.
Remove the workout from workouts.json and return a success message.
Deployment Instructions
Ensure your package.json has a start script: "start": "node server.js"
Store sensitive data (API keys or JWT secrets) in .env. Do not commit .env.
Use process.env.PORT for server port.
Push code to GitHub and deploy to Render using the Web Service setup.
Submission Requirements
Compress your project folder into a .zip or .rar file.

Your submission must contain:

Complete project code (server.js, routes, middlewares, package.json)

.env.example with required environment variables

README.md with:

Local run instructions
API URL
Endpoint documentation with authentication details
PDF with:

Postman test screenshots for all endpoints
Render dashboard screenshot showing successful deployment
Short explanation of challenges faced
Submit only the compressed file (.zip or .rar) on the exam portal.