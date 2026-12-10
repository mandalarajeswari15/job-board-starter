
# CareerNest Job Portal

CareerNest is a responsive job portal built with:

- HTML
- CSS
- JavaScript
- Node.js
- JSON file storage

## Features

- 25 sample job listings
- Job search
- Location search
- Job type filters
- Work mode filters
- Experience filters
- Sort by latest or salary
- Save and remove saved jobs
- Job details popup
- Responsive design
- JSON API
- Automated tests

## Requirements

Node.js version 20 or above.

## Installation

Open the project directory in VS Code.

Open the terminal and run:

```bash
npm start
```

Open this address in your browser:

http://localhost:3000

## Run tests

```bash
npm test
```

## API endpoints

GET /api/jobs

GET /api/saved

POST /api/saved

Example body:

```json
{
  "jobId": 1
}
```

DELETE /api/saved/1

## Important

All included jobs are fictional demo listings.
Salary details are sample data, not verified offers.
Application links search LinkedIn for matching job titles.
