# 1. Use the official lightweight Node.js image
FROM node:20-alpine

# 2. Set the working directory inside the container
WORKDIR /app

# 3. Copy package files and prisma schema first to optimize Docker layer caching
COPY package*.json ./
COPY prisma ./prisma/

# 4. Install all application dependencies
RUN npm install

# 5. Generate the Prisma Client specifically for this Linux container environment
RUN npx prisma generate

# 6. Copy the rest of your local application code into the container
COPY . .

# 7. Expose the port your Express app listens on
EXPOSE 3000

# 8. Push the schema to the database and start the application
CMD ["sh", "-c", "npx prisma db push && npm start"]