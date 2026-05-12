import { Platform } from "react-native";

export const API_BASE_URL =
  Platform.OS === "android" ? "http://10.0.2.2:5000/api" : "http://localhost:5000/api";

export const demoCredentials = {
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
};

async function request(path, { method = "GET", token, body } = {}) {
  const headers = {
    Accept: "application/json"
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const options = {
    method,
    headers
  };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, options);
  const text = await response.text();
  const data = text ? JSON.parse(text) : {};

  if (!response.ok) {
    throw new Error(data.message || "API request failed.");
  }

  return data;
}

export const api = {
  health() {
    return request("");
  },
  docs() {
    return request("/docs");
  },
  login(credentials) {
    return request("/auth/login", {
      method: "POST",
      body: credentials
    });
  },
  register(payload) {
    return request("/auth/register", {
      method: "POST",
      body: payload
    });
  },
  logout(token) {
    return request("/auth/logout", {
      method: "POST",
      token
    });
  },
  me(token) {
    return request("/auth/me", { token });
  },
  getUsers(token, params = {}) {
    const query = new URLSearchParams(params).toString();
    return request(`/users${query ? `?${query}` : ""}`, { token });
  },
  getUser(token, id) {
    return request(`/users/${id}`, { token });
  },
  getDonations(params = {}) {
    const query = new URLSearchParams(params).toString();
    return request(`/donations${query ? `?${query}` : ""}`);
  },
  getDonation(id) {
    return request(`/donations/${id}`);
  },
  createDonation(token, payload) {
    return request("/donations", {
      method: "POST",
      token,
      body: payload
    });
  },
  updateDonation(token, donationId, payload) {
    return request(`/donations/${donationId}`, {
      method: "PATCH",
      token,
      body: payload
    });
  },
  acceptDonation(token, donationId, payload = {}) {
    return request(`/donations/${donationId}/accept`, {
      method: "PATCH",
      token,
      body: payload
    });
  },
  updateDonationStatus(token, donationId, status) {
    return request(`/donations/${donationId}/status`, {
      method: "PATCH",
      token,
      body: { status }
    });
  },
  deleteDonation(token, donationId) {
    return request(`/donations/${donationId}`, {
      method: "DELETE",
      token
    });
  },
  getTasks(token) {
    return request("/tasks", { token });
  },
  assignTask(token, donationId, payload) {
    return request(`/tasks/${donationId}/assign`, {
      method: "POST",
      token,
      body: payload
    });
  },
  markPickedUp(token, taskId) {
    return request(`/tasks/${taskId}/pickup`, {
      method: "PATCH",
      token
    });
  },
  markDelivered(token, taskId) {
    return request(`/tasks/${taskId}/deliver`, {
      method: "PATCH",
      token
    });
  },
  getImpact() {
    return request("/impact");
  },
  getProfile(token) {
    return request("/profile", { token });
  },
  updateProfile(token, payload) {
    return request("/profile", {
      method: "PATCH",
      token,
      body: payload
    });
  },
  getNotifications(token) {
    return request("/notifications", { token });
  },
  markNotificationRead(token, notificationId) {
    return request(`/notifications/${notificationId}/read`, {
      method: "PATCH",
      token
    });
  },
  markAllNotificationsRead(token) {
    return request("/notifications/read-all", {
      method: "PATCH",
      token
    });
  }
};
