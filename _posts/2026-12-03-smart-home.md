---
layout: post
title: "Building an AI-Powered Smart Home Floor Plan with MCP"
date: 2026-12-03
categories: [Projects, Smart Home, AI]
tags: [Smart Home, Model Context Protocol, MCP, ASP.NET Core, React, SignalR, .NET 10, AI Integration]
---

# Building an AI-Powered Smart Home Floor Plan with MCP

What if you could control your smart home not only through a graphical interface but also by simply asking an AI assistant to do it for you?

That's the idea behind my latest project: **Smart Home Floor Plan**, a full-stack application that combines an interactive home floor plan, real-time communication, REST APIs, and the Model Context Protocol (MCP) to demonstrate how AI assistants can interact with smart home systems.

The goal was to explore how we can bridge traditional application development with AI-powered interactions, making it possible for users to control room lighting using either a visual interface or natural language.

**GitHub Repository:** [joealfa/smart-home](https://github.com/joealfa/smart-home)

## The Idea Behind the Project

Smart home applications traditionally provide users with dashboards, buttons, and switches to control connected devices. While these interfaces work well, I wanted to experiment with another approach: allowing AI assistants to interact directly with the application.

Imagine asking an AI assistant:

- "Turn on the kitchen and living room lights."
- "Which rooms currently have their lights turned off?"
- "Turn off all the lights."

Instead of manually navigating through a dashboard and toggling individual switches, an AI assistant can understand these requests and execute the appropriate operations through MCP tools.

To demonstrate this concept, I built an interactive floor plan where users can see the different rooms in a house and control their lighting states.

## What Does the Application Do?

The application provides two ways to interact with the smart home.

### 1. Interactive Smart Home Floor Plan

The frontend provides an interactive SVG-based floor plan representing different rooms in a house.

Users can click on individual rooms to turn their lights on or off. The interface also displays the current lighting state, making it easy to see which rooms are illuminated.

The idea is to provide a simple and intuitive visual representation of a smart home rather than relying entirely on traditional control panels.

### 2. AI-Powered Smart Home Control

This is where the project becomes particularly interesting.

The application includes an MCP server that exposes smart home operations as tools that AI assistants can discover and invoke.

Instead of manually interacting with the frontend, users can communicate with an MCP-compatible AI assistant using natural language.

For example, asking an assistant to turn on the kitchen lights allows it to invoke the appropriate MCP tool and update the room's lighting state.

This makes the application a practical demonstration of how MCP can connect AI assistants to existing applications and services.

## Architecture and Technology Stack

I wanted to build the project using technologies that provide a good balance between performance, maintainability, and developer productivity.

Here is the technology stack behind the application:

| Component | Technology |
|---|---|
| Frontend | React 18 |
| Build Tool | Vite 7 |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| Backend | ASP.NET Core 10 Web API |
| Real-Time Communication | SignalR |
| Database | SQL Server |
| ORM | Entity Framework Core 10 |
| AI Integration | Model Context Protocol (MCP) |
| API Documentation | OpenAPI and Scalar |

The application is divided into two primary components: the React frontend and the ASP.NET Core backend.

The backend handles room management, database operations, real-time communication, and MCP tool definitions, while the frontend provides the interactive floor plan.

## How the Application Works

At a high level, the application follows this architecture:

1. The React frontend communicates with the ASP.NET Core backend through REST API endpoints.
2. The backend manages room information and lighting states using Entity Framework Core and SQL Server.
3. SignalR broadcasts room state changes to connected clients.
4. The MCP server exposes room operations as tools that AI assistants can invoke.
5. When an AI assistant executes an operation, the backend updates the corresponding room state.
6. Connected frontend clients receive the updated state through SignalR.

This architecture allows the graphical interface and AI assistants to interact with the same backend services without implementing separate business logic for each interaction method.

## Real-Time Updates with SignalR

One of the important features of the project is real-time synchronization.

Imagine having multiple browser windows open, all displaying the same floor plan. If someone turns on a room's light in one browser, the other connected browsers should immediately reflect that change.

This is where SignalR comes in.

Rather than requiring users to refresh the page or continuously poll the backend for updates, SignalR allows the server to push changes to connected clients.

Whenever a room's lighting state changes, connected clients can receive the updated information and refresh their interfaces accordingly.

This provides a more responsive experience and demonstrates how real-time communication can be integrated into a modern web application.

## Integrating Model Context Protocol (MCP)

The most interesting part of this project is the integration of the Model Context Protocol.

MCP provides a standardized way for AI applications to interact with external tools and services.

Instead of building custom integrations for every AI assistant, I can expose application functionality through an MCP server and allow compatible clients to discover and use the available tools.

For this project, I implemented the following MCP tools:

| MCP Tool | Description |
|---|---|
| `GetAllRooms` | Retrieves the status of all rooms. |
| `GetRoomStatus` | Retrieves the lighting status of a specific room. |
| `IlluminateRoom` | Turns on the light in a room. |
| `ExtinguishRoom` | Turns off the light in a room. |
| `ToggleRoom` | Toggles the lighting state of a room. |

These tools allow an AI assistant to understand the available operations and interact with the smart home application.

For example, a user could ask:

> Turn on the kitchen and living room lights.

The AI assistant can determine which tools to invoke and execute the necessary operations through the MCP server.

Similarly, a user could ask:

> Which rooms currently have their lights turned off?

The assistant can use `GetAllRooms` to retrieve the current room states and provide a natural-language response.

### Connecting to Claude Desktop

One of the benefits of using MCP is that the server can be connected to compatible AI clients.

For example, Claude Desktop can connect to the application using its MCP endpoint.

The configuration looks like this:

```json
{
  "mcpServers": {
    "floor-plan": {
      "url": "http://localhost:5050/mcp"
    }
  }
}
```

Once configured and the application is running, Claude Desktop can discover the available tools and use them to interact with the floor plan.

### Connecting to Claude Code

The application can also be registered with Claude Code using its CLI:

```bash
claude mcp add --transport http floor-plan http://localhost:5050/mcp
```

This makes it possible to explore and interact with the smart home functionality directly through an MCP-compatible development environment.

## REST API and Developer Experience

Aside from MCP, the application also exposes a REST API for managing room illumination states.

I included Scalar as an interactive API explorer, making it easier to inspect and test the available endpoints.

The application exposes several useful local development endpoints:

| Endpoint | Purpose |
|---|---|
| `http://localhost:5173` | React frontend |
| `http://localhost:5050/scalar` | Scalar API explorer |
| `http://localhost:5050/mcp` | MCP server |
| `http://localhost:5050/hubs/floor-plan` | SignalR hub |

Having both REST API and MCP interfaces makes the application accessible to traditional clients as well as AI-powered applications.

## Project Structure

I organized the repository to keep the frontend and backend concerns separated.

```text
smart-home/
├── api/
│   └── FloorPlan.Api/
│       ├── Controllers/
│       ├── Data/
│       ├── Hubs/
│       ├── Mcp/
│       ├── Models/
│       ├── Services/
│       └── Program.cs
│
├── ui/
│   └── src/
│       ├── components/
│       ├── hooks/
│       ├── services/
│       └── types/
│
├── docs/
│   ├── INSTRUCTIONS.md
│   └── PROJECT_PLAN.md
│
├── LICENSE
└── README.md
```

The backend contains the API controllers, database context, SignalR hub, MCP definitions, models, and business logic.

The frontend contains reusable React components, custom hooks, API services, and TypeScript definitions.

This separation keeps the application easier to maintain and provides room for future improvements.

## Running the Project Locally

If you want to explore the project or run it on your machine, you will need:

- .NET 10 SDK
- Node.js 20 or later
- npm
- A SQL Server instance accessible at `localhost`

### Step 1: Configure the Database

Navigate to the backend project:

```bash
cd api/FloorPlan.Api
```

Configure your SQL Server connection string using .NET User Secrets:

```bash
dotnet user-secrets set "ConnectionStrings:DefaultConnection" \
  "Server=localhost;Database=FloorPlanDb;User Id=sa;Password=YOUR_PASSWORD;TrustServerCertificate=True;"
```

### Step 2: Start the Backend

Run the ASP.NET Core application:

```bash
dotnet run
```

The API starts at:

```text
http://localhost:5050
```

On its first run, the application automatically applies database migrations and seeds six rooms.

### Step 3: Start the Frontend

Open another terminal and navigate to the UI directory:

```bash
cd ui
```

Install the dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

The React application will be available at:

```text
http://localhost:5173
```

Once both applications are running, you can open the floor plan, interact with the rooms, and explore the available API and MCP integrations.

## What I Learned from Building This

This project was a great opportunity to explore how AI assistants can interact with traditional software applications.

A few things that stood out during development:

**1. MCP opens up new possibilities for application integration.**

Instead of limiting an application to its graphical interface or REST API, MCP provides another way to expose functionality to AI assistants.

**2. AI does not need to replace existing application architecture.**

The MCP server works alongside the existing backend services. The same business logic can support both traditional application interactions and AI-driven operations.

**3. Real-time communication makes applications feel more responsive.**

Combining SignalR with an interactive frontend provides immediate feedback when room states change.

**4. Separation of concerns matters.**

Keeping the frontend, backend, database operations, real-time communication, and MCP integration organized makes the application easier to extend.

## What's Next?

This project is currently a demonstration of an AI-integrated smart home lighting system, but there are plenty of opportunities to expand it.

Some ideas I would like to explore in the future include:

- **Physical smart device integration:** Connect actual smart bulbs, switches, and other IoT devices.
- **More device types:** Extend the system beyond lighting to include fans, air conditioning, sensors, and other appliances.
- **Automation and scheduling:** Allow users to configure routines based on time, events, or room conditions.
- **More advanced AI interactions:** Enable assistants to execute more complex multi-step smart home operations.
- **Device monitoring:** Introduce additional information such as temperature, humidity, and energy consumption.
- **Authentication and authorization:** Add user accounts and permissions for controlling different devices and rooms.

These improvements could turn the current demonstration into a more complete smart home management platform.

## Final Thoughts

Building this project gave me an opportunity to combine several technologies I enjoy working with: React, ASP.NET Core, SignalR, Entity Framework Core, and the Model Context Protocol.

What makes it particularly interesting is the ability to control the same application through two different approaches: a traditional graphical interface and an AI assistant using natural language.

I believe MCP represents an interesting direction for application development. As AI assistants become more capable, exposing application functionality through standardized tools can make existing systems much more accessible and flexible.

This project is a small demonstration of that idea, and I'm looking forward to exploring what else can be built with it.

If you're interested in the implementation, feel free to check out the source code:

**[View the Smart Home Floor Plan repository on GitHub](https://github.com/joealfa/smart-home)**

Feedback, suggestions, and contributions are always welcome!

---

*Built with React, ASP.NET Core, SignalR, SQL Server, and Model Context Protocol (MCP).*
