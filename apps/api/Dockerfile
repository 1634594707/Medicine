FROM node:20-alpine

WORKDIR /app

COPY package.json ./
COPY tsconfig.json nest-cli.json ./
COPY src ./src
COPY test ./test

RUN npm install
RUN npm run build

EXPOSE 3001
CMD ["npm", "run", "start:prod"]

