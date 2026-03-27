FROM node:20-alpine

WORKDIR /app
COPY package.json ./
COPY next.config.js tsconfig.json next-env.d.ts ./
COPY app ./app
COPY components ./components
COPY lib ./lib

RUN npm install
RUN npm run build

EXPOSE 3002
CMD ["npm", "run", "start"]

