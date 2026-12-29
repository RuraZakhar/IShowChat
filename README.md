# IShowChat — Real-time Chat

IShowChat is a real-time chat application built with a modern full-stack architecture.  
The project provides instant messaging, AI-powered sentiment analysis, persistent data storage, and a clean user experience.

## Application URL

[Production](https://blue-bush-06f7b2303.7.azurestaticapps.net/) · [Preview](https://blue-bush-06f7b2303-preview.westeurope.7.azurestaticapps.net/)

## Releases

[GitHub Actions](https://github.com/RuraZakhar/IShowChat/actions/workflows/ci.yml) runs backend and frontend tests, lint and builds for pull requests and pushes to main. A successful push to main publishes the tested API and UI to Production. Pull requests never deploy.

To refresh the Preview UI, select Run workflow on main and choose preview. Both sites use the same API and database. Schema migrations are not applied automatically.

Azure trusts the main branch through OIDC. The workflow uses repository variables AZURE_CLIENT_ID, AZURE_TENANT_ID and AZURE_SUBSCRIPTION_ID.

## Features

### Real-time Messaging

IShowChat allows users to send and receive messages instantly without refreshing the page.

Main capabilities:

- Live message delivery
- Real-time chat updates
- Smooth communication experience
- SignalR-based connection between frontend and backend

### AI Sentiment Analysis

The application includes AI-based sentiment analysis for chat messages.

This feature can help identify the emotional tone of messages, such as:

- Positive
- Neutral
- Negative

### Data Persistence

Messages and application data are stored in a database, allowing the chat history to remain available after reloads or reconnects.

Main benefits:

- Persistent chat data
- Reliable storage
- Database-backed application state

### User Experience

The frontend is designed to be simple, responsive, and easy to use.

User experience features include:

- Clean chat interface
- Fast frontend built with Vite
- Responsive styling with Tailwind CSS
- Smooth real-time updates

## Tech Stack

### Backend

- ASP.NET Core 10.0
- REST API
- Azure SignalR integration

### Real-time Communication

- Azure SignalR Service

### Database

- PostgreSQL on Neon (Frankfurt)
- Entity Framework Core migrations

### Frontend

- React
- Vite
- Tailwind CSS

### Deployment

- Azure Web Apps
- Azure Static Web Apps

## Security

All sensitive configuration values are managed securely through Azure Environment Variables.

This includes:

- API keys
- Connection strings
- Service endpoints
- Database configuration

Sensitive data is not committed to GitHub.

## Hosting Note

The API runs on Azure App Service F1. [GitHub Actions](https://github.com/RuraZakhar/IShowChat/actions/workflows/api-live.yml) checks `GET /health/live` every ten minutes and records the response time. This endpoint returns HTTP 204 without querying the database. Scheduled checks can be delayed, so the API may still need a cold start.

Opening the site calls `GET /health/ready` to start the database connection. Joining a room loads its latest 50 messages. The client retries failed connections and rejoins after transport loss. If retries run out, select **Try again**.

## Project Structure

The application is split into frontend and backend parts:

- Frontend handles the user interface and chat experience
- Backend handles API logic, real-time communication, AI integration, and database access
- Azure services provide hosting, database storage, and real-time messaging infrastructure

## Author

Zakhar Rura
