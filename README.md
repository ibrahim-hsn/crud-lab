# DM Dispatch Load Board (Bootstrap + jQuery DataTables + Neon + Vercel)

## Deploy
1. Upload this folder to a new GitHub repository.
2. In Vercel: Add New > Project > import the repository (framework preset: Other) > Deploy.
3. In the Vercel project, open Storage, create a Neon database and connect it to the project.
   This adds the DATABASE_URL environment variable.
4. Open the database in Neon, go to SQL Editor, paste schema.sql and click Run.
5. In Vercel, redeploy so the function picks up DATABASE_URL.

## Files
- public/index.html, public/main.js  the page
- public/css/bootstrap.css           the only stylesheet
- public/js/                         jQuery, Bootstrap and DataTables
- api/loads.js                       serverless CRUD function
- schema.sql                         table and sample rows

No CDN links. The page only calls its own /api/loads.
There is no login: anyone with the link can edit the data.
