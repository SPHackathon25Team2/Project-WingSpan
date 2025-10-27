# Wind Farm Site Analyzer

AI-powered platform for analyzing multiple data sources to recommend optimal wind farm development sites.

## Features

- 🗺️ Interactive GIS Dashboard with multi-layer visualization
- 🤖 AI-powered site suitability scoring
- 📊 Data processing pipeline for geospatial analysis
- 🏗️ Turbine layout optimization
- 📋 Automated report generation
- 👥 Role-based user management

## Tech Stack

- **Frontend**: React + TypeScript + Tailwind CSS
- **Backend**: Flask + Python
- **Database**: DuckDB
- **GIS**: Leaflet.js + D3.js
- **ML**: Scikit-learn + GeoPandas

## Quick Start

### Prerequisites

- Python 3.9+
- Node.js 16+
- npm or yarn

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Create virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Run Flask server:
```bash
python app.py
```

Backend will be available at `http://localhost:5000`

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start development server:
```bash
npm start
```

Frontend will be available at `http://localhost:3000`

## Development

### Project Structure

```
wind-farm-analyzer/
├── backend/
│   ├── app.py              # Flask application entry point
│   ├── models/             # Data models
│   ├── services/           # Business logic services
│   ├── routes/             # API route handlers
│   ├── data/               # Data storage (JSON, uploads)
│   └── requirements.txt    # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── services/       # API services
│   │   ├── types/          # TypeScript type definitions
│   │   └── App.tsx         # Main application component
│   ├── public/             # Static assets
│   └── package.json        # Node.js dependencies
└── .kiro/specs/            # Feature specifications
```

### Default Users (Development)

- **Analyst**: `john_analyst` / `password123`
- **Engineer**: `sarah_engineer` / `password123`  
- **Manager**: `mike_manager` / `password123`

## API Endpoints

- `GET /api/health` - Health check
- `GET /api/hello` - Hello world test

## Next Steps

1. Check the implementation tasks in `.kiro/specs/wind-farm-site-analyzer/tasks.md`
2. Start with authentication system implementation
3. Build GIS dashboard components
4. Implement data processing pipeline
5. Add ML model integration

## Contributing

This project follows the spec-driven development methodology. See the requirements, design, and task documents in `.kiro/specs/wind-farm-site-analyzer/` for detailed implementation guidance.