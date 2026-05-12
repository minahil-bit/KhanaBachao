# Khana Bachao React Native UI

Static React Native / Expo implementation of the Khana Bachao food donation app screens from the provided reference.

## Run

```bash
npm install
npm run start
```

The app uses one `App.js` file with in-app screen switching, so no extra navigation or icon package is required.

## Backend

```bash
cd backend
npm install
npm run dev
```

The API runs at `http://localhost:5000/api`. If `MONGO_URI` is not set, it uses seeded in-memory demo data so the endpoints still work while you set up MongoDB.
