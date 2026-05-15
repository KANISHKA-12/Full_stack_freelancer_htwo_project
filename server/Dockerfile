# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY prisma ./prisma/

# Install all dependencies (including dev dependencies for building)
RUN npm install

# Generate Prisma Client (needs schema file which is already copied)
RUN npx prisma generate

# Copy rest of the source code
COPY . .

# Build TypeScript
RUN npm run build

EXPOSE 4000

CMD [ "npm", "start" ]