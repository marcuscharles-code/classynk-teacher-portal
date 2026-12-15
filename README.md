# Classynk Teacher Portal

Build the **Classynk Teacher Portal**, the teacher-facing platform for the existing Classynk School Management System.

**Important:** The admin backend is already completed. Do not rebuild or duplicate it. Focus exclusively on the teacher portal and use mock data olny, dont use or create any backend

### Brand & Design

Use Classynk brand colors:

- Deep Green: `#084236`
- Cream: `#FEFAF1`
- Orange: `#FC9F30`
- Light Orange: `#F9E4C7`

Create a premium, modern, responsive, easy-to-use teacher dashboard.

### Core Features

1. **Teacher Dashboard & Profile:** Display personalized dashboard with assigned classes, subjects, upcoming lessons, attendance summary, pending assignments, examination activities, and notifications. Teachers can view and update permitted profile information.

2. **Salary & Staff Information:** View salary details, payment history, employment information, allowances, deductions, and important school announcements. all info are read-only.

3. **class Attendance:** Allow teachers to  mark their class studnet attendance, view daily attendance, attendance history, and monthly summaries.

4. **Class Management:** Teachers can view their assigned classes, subjects, class timetables, and manage students within their assigned classes. Support viewing student profiles, academic performance, attendance, and relevant records.

5. **CBT Question Management:** Allow teachers to create and manage CA tests, examinations, and mock tests for their assigned subjects and classes. Support multiple-choice and other configured question types, options, correct answers, marks, instructions, duration, and scheduling. Teachers should be able to preview, edit, save drafts, and submit assessments for approval or publication according to existing permissions.

6. **Result Release Settings:** When creating a test or examination, teachers can choose between:

   - **Automatic Results:** Students see their scores immediately after submitting.
   - **Manual Result Release:** Students submit their assessments but cannot see their scores until the teacher reviews and releases the results.

   Teachers should be able to review submissions, view scores, manage results, and publish results when appropriate.

7. **Assignments:** Create assignments for assigned classes, set instructions and deadlines, receive student submissions, review work, grade submissions, and provide feedback.

8. **Student Performance:** View subject performance, test scores, examination results, assignment records, and class performance summaries.

###

Ensure all actions are functional, with proper validation, loading states, notifications, and error handling.

**Final instruction:** The admin backend and other existing systems are already built. Do not rebuild them. Develop only the teacher-facing portal and integrate it with only mock data for now as demo

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/a45faf95-c0bc-4a9d-b63b-c52f733ff36c).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
