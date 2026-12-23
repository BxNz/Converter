# FROM mcr.microsoft.com/playwright:v1.66.1-noble

# WORKDIR /app

# ENV NODE_ENV=production \
#     PORT=3000 \
#     PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1

# COPY package*.json ./
# RUN npm ci --omit=dev

# COPY . .

# EXPOSE 3000

# CMD ["npm", "start"]


FROM mcr.microsoft.com/playwright:v1.66.1-noble

WORKDIR /app

ENV NODE_ENV=production
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1

COPY package*.json ./

RUN npm ci --omit=dev

COPY . .

EXPOSE 3000

CMD ["npm", "start"]
