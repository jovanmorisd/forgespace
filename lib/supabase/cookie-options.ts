// For the cookies that keep you signed in. Used by server.ts and proxy.ts, which both write them.
export const cookieOptions = {
  httpOnly: true, // JavaScript in the page can't read them. Only our server needs them.
  secure: process.env.NODE_ENV === "production", // only sent over https
};
