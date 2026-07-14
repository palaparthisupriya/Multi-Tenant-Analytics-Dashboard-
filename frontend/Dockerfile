# React Frontend Dockerfile
FROM node:20-alpine

WORKDIR /app

# Install dependencies
COPY package.json .
RUN npm install

# Copy source
COPY . .

# Expose Vite dev server port
EXPOSE 3000

# Run vite dev server (development mode for hot-reload)
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "3000"]
