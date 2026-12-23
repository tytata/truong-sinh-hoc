import axios from "axios";
import { authHeaders, logout } from "./api";

jest.mock("axios", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    request: jest.fn(),
  },
}));

describe("authHeaders", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test("adds the Strapi bearer token without an API key", () => {
    localStorage.setItem("authToken", "user-jwt");

    expect(authHeaders()).toEqual({ Authorization: "Bearer user-jwt" });
  });

  test("returns no authorization header without a token", () => {
    expect(authHeaders()).toEqual({});
  });
});

test("logout asks Strapi to revoke the current token", async () => {
  localStorage.setItem("authToken", "user-jwt");
  axios.post.mockResolvedValue({});

  await logout();

  expect(axios.post).toHaveBeenCalledWith(
    expect.stringMatching(/\/auth\/logout$/),
    {},
    { headers: { Authorization: "Bearer user-jwt" } },
  );
});
