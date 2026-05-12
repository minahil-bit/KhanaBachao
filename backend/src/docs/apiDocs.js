const apiDocs = {
  name: "Khana Bachao API",
  version: "1.0.0",
  baseUrl: "http://localhost:5000/api",
  authHeader: "Authorization: Bearer <token>",
  demoAccounts: {
    donor: {
      phone: "+923001111111",
      password: "password123"
    },
    ngo: {
      phone: "+923002222222",
      password: "password123"
    },
    volunteer: {
      phone: "+923003333333",
      password: "password123"
    }
  },
  endpoints: [
    { method: "GET", path: "/api", auth: false, description: "API health summary" },
    { method: "GET", path: "/api/docs", auth: false, description: "Full API endpoint list" },
    { method: "POST", path: "/api/auth/register", auth: false, description: "Register a donor, NGO, or volunteer" },
    { method: "POST", path: "/api/auth/login", auth: false, description: "Login and receive JWT token" },
    { method: "POST", path: "/api/auth/logout", auth: true, description: "Client-side logout confirmation" },
    { method: "GET", path: "/api/auth/me", auth: true, description: "Current user" },
    { method: "GET", path: "/api/users?role=volunteer", auth: true, description: "List users, optionally filtered by role" },
    { method: "GET", path: "/api/users/:id", auth: true, description: "Get one user" },
    { method: "GET", path: "/api/donations", auth: false, description: "List donations" },
    { method: "GET", path: "/api/donations?status=posted", auth: false, description: "List donations by status" },
    { method: "GET", path: "/api/donations/:id", auth: false, description: "Get donation details" },
    { method: "POST", path: "/api/donations", auth: true, description: "Donor creates donation" },
    { method: "PATCH", path: "/api/donations/:id", auth: true, description: "Donor edits posted or accepted donation" },
    { method: "PATCH", path: "/api/donations/:id/accept", auth: true, description: "NGO accepts a posted donation" },
    { method: "PATCH", path: "/api/donations/:id/status", auth: true, description: "Update donation status" },
    { method: "DELETE", path: "/api/donations/:id", auth: true, description: "Donor deletes a posted donation" },
    { method: "GET", path: "/api/tasks", auth: true, description: "List role-specific tasks" },
    { method: "POST", path: "/api/tasks/:donationId/assign", auth: true, description: "NGO assigns volunteer to donation" },
    { method: "PATCH", path: "/api/tasks/:id/pickup", auth: true, description: "Mark pickup complete" },
    { method: "PATCH", path: "/api/tasks/:id/deliver", auth: true, description: "Mark delivery complete" },
    { method: "GET", path: "/api/impact", auth: false, description: "Impact dashboard stats" },
    { method: "GET", path: "/api/profile", auth: true, description: "Profile and user stats" },
    { method: "PATCH", path: "/api/profile", auth: true, description: "Update name, phone, or city" },
    { method: "GET", path: "/api/notifications", auth: true, description: "List notifications" },
    { method: "PATCH", path: "/api/notifications/read-all", auth: true, description: "Mark all notifications read" },
    { method: "PATCH", path: "/api/notifications/:id/read", auth: true, description: "Mark one notification read" }
  ]
};

module.exports = apiDocs;
