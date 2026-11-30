/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  // Lets you open the dev server through ngrok on your phone
  allowedDevOrigins: ["*.ngrok-free.app", "*.ngrok.app", "*.trycloudflare.com"],
};

export default nextConfig;
