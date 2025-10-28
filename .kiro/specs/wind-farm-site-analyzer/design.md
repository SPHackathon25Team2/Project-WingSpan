# WingSpan - Design Document
Wind Farm Site Analyzer App - Titled as WingSpan

## Overview

The Wind Farm Site Analyzer is a full-stack web application built with Flask (Python) backend and React frontend. The system processes geospatial data through ML pipelines to generate site suitability scores and provides interactive GIS visualization for wind farm development decision-making.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph "Frontend (React + Tailwind)"
        A[Login Component]
        B[Overview Dashboard]
        C[Data Upload Interface]
        D[Planning Tools]
        E[Reports Section]
    end
    
    subgraph "Backend (Flask)"
        F[Authentication Service]
        G[Data Processing Pipeline]
        H[ML Model Service]
        I[GIS Analysis Engine]
        J[Report Generator]
    end
    
    subgraph "Data Layer"
        K[JSON User Store]
        L[SQLite/DuckDB]
        M[File Storage]
        N[Processed Data Cache]
    end
    
    subgraph "External Services"
        O[Open Maps API]
        P[AWS Bedrock/ChatGPT]
        Q[Weather APIs]
    end
    
    A --> F
    B --> I
    C --> G
    D --> H
    E --> J
    
    F --> K
    G --> L
    H --> N
    I --> L
    J --> P
    
    G --> O
    H --> Q
```

### Technology Stack

**Frontend:**
- React 18 with TypeScript
- Tailwind CSS for styling
- D3.js for GIS visualization
- Leaflet.js for map interactions
- Axios for API communication
- React Query for state management

**Backend:**
- Flask 2.3 with Python 3.9+
- Flask-CORS for cross-origin requests
- GeoPandas for geospatial data processing
- Scikit-learn for ML model implementation
- Shapely for geometric operations
- SQLAlchemy for database ORM

**Data Storage:**
- DuckDB for analytical queries
- JSON files for user profiles (MVP)
- Local file system for SHAP files
- Redis for session caching (optional)

## Components and Interfaces

### Frontend Components

#### 1. Authentication Module
```typescript
interface User {
  id: string;
  username: string;
  role: 'analyst' | 'engineer' | 'manager';
  projects: string[];
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => void;
}
```

#### 2. Overview Dashboard Component
```typescript
interface GISLayer {
  id: string;
  name: string;
  type: 'environmental' | 'operational' | 'grid' | 'wind';
  visible: boolean;
  data: GeoJSON;
  style: LayerStyle;
}

interface FilterState {
  windSpeed: [number, number];
  proximityToSettlements: number;
  proximityToRoads: number;
  terrainSlope: [number, number];
  landTypes: string[];
}
```

#### 3. Data Upload Interface
```typescript
interface UploadedFile {
  id: string;
  filename: string;
  category: DataCategory;
  status: 'processing' | 'completed' | 'error';
  metadata: FileMetadata;
}

type DataCategory = 'environmental' | 'operational' | 'public_infra' | 'grid_infra' | 'wind_resource';
```

#### 4. Site Planning Interface
```typescript
interface TurbineSpec {
  id: string;
  rotorDiameter: number; // 160m, 130m, 100m
  costPerTurbine: number; // £2.5M, £1.6M, £1M
  label: string;
}

interface SiteRecommendation {
  id: string;
  coordinates: [number, number];
  suitabilityScore: number;
  windSpeed: number;
  maxTurbines: number;
  energyYield: number; // Calculated using formula
  totalCost: number;
  isInRedZone: boolean;
}

interface PlanningFilters {
  district: string; // Scotland districts (currently Northern Scotland data available)
  selectedTurbine: TurbineSpec;
}
```

### Backend Services

#### 1. Data Processing Pipeline
```python
class DataProcessor:
    def validate_shapefile(self, file_path: str) -> ValidationResult
    def categorize_data(self, file_path: str) -> DataCategory
    def clean_geospatial_data(self, data: gpd.GeoDataFrame) -> gpd.GeoDataFrame
    def prepare_ml_features(self, data: gpd.GeoDataFrame) -> pd.DataFrame
```

#### 2. ML Model Service
```python
class SuitabilityModel:
    def __init__(self):
        self.model = RandomForestRegressor()
        self.feature_columns = [
            'wind_speed_avg', 'distance_to_grid', 'distance_to_roads',
            'terrain_slope', 'land_type_encoded', 'environmental_score'
        ]
    
    def train(self, features: pd.DataFrame, targets: pd.Series) -> None
    def predict_suitability(self, features: pd.DataFrame) -> np.ndarray
    def get_feature_importance(self) -> Dict[str, float]
```

#### 3. GIS Analysis Engine
```python
class GISAnalyzer:
    def calculate_turbine_layout(self, site_polygon: Polygon, turbine_specs: TurbineSpecs) -> TurbineLayout
    def filter_by_constraints(self, sites: gpd.GeoDataFrame, constraints: FilterCriteria) -> gpd.GeoDataFrame
    def calculate_proximity_metrics(self, sites: gpd.GeoDataFrame, reference_layers: List[gpd.GeoDataFrame]) -> gpd.GeoDataFrame
    def exclude_red_zones(self, sites: gpd.GeoDataFrame, red_zones: gpd.GeoDataFrame) -> gpd.GeoDataFrame
    def filter_by_wind_speed(self, sites: gpd.GeoDataFrame, min_wind_speed: float = 7.0) -> gpd.GeoDataFrame

#### 4. Site Planning Service
```python
class SitePlanningService:
    def get_top_sites(self, district: str, turbine_spec: dict, limit: int = 3) -> List[SiteRecommendation]
    def calculate_energy_yield(self, wind_speed: float, rotor_diameter: float, num_turbines: int) -> float
    def calculate_max_turbines(self, site_area: float, rotor_diameter: float) -> int
    def get_available_districts(self) -> List[str]  # Currently returns Northern Scotland districts
    
    @staticmethod
    def energy_yield_formula(wind_speed: float, rotor_diameter: float, num_turbines: int, air_density: float = 1.225) -> float:
        """
        Energy [KWh] = 0.6 * ½ * ρ * (3.14 * 0.25 * D²) * v³ * 8760 * no.turbines * (1/1000000)
        """
        return 0.6 * 0.5 * air_density * (3.14 * 0.25 * rotor_diameter**2) * wind_speed**3 * 8760 * num_turbines * (1/1000000)
```

## Data Models

### Database Schema (DuckDB)

```sql
-- Sites table for processed site data
CREATE TABLE sites (
    id UUID PRIMARY KEY,
    geometry GEOMETRY,
    wind_speed_avg FLOAT,
    suitability_score FLOAT,
    land_type VARCHAR(50),
    distance_to_grid FLOAT,
    distance_to_roads FLOAT,
    terrain_slope FLOAT,
    environmental_constraints BOOLEAN,
    created_at TIMESTAMP,
    user_id VARCHAR(50)
);

-- Projects table for user analysis sessions
CREATE TABLE projects (
    id UUID PRIMARY KEY,
    user_id VARCHAR(50),
    name VARCHAR(100),
    region VARCHAR(100),
    filter_settings JSON,
    selected_sites JSON,
    created_at TIMESTAMP,
    updated_at TIMESTAMP
);

-- Reports table for generated reports
CREATE TABLE reports (
    id UUID PRIMARY KEY,
    project_id UUID,
    report_type VARCHAR(50),
    content TEXT,
    generated_at TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id)
);
```

### File Structure
```
wind-farm-analyzer/
├── backend/
│   ├── app.py
│   ├── models/
│   │   ├── user.py
│   │   ├── site.py
│   │   └── project.py
│   ├── services/
│   │   ├── auth_service.py
│   │   ├── data_processor.py
│   │   ├── ml_service.py
│   │   ├── gis_analyzer.py
│   │   └── report_generator.py
│   ├── routes/
│   │   ├── auth.py
│   │   ├── data.py
│   │   ├── analysis.py
│   │   └── reports.py
│   └── data/
│       ├── uploads/
│       ├── processed/
│       └── users.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Auth/
│   │   │   ├── Dashboard/
│   │   │   ├── DataUpload/
│   │   │   ├── Planning/
│   │   │   └── Reports/
│   │   ├── services/
│   │   │   ├── api.ts
│   │   │   ├── auth.ts
│   │   │   └── gis.ts
│   │   ├── hooks/
│   │   ├── utils/
│   │   └── types/
│   └── public/
└── requirements.txt
```

## Error Handling

### Frontend Error Handling
- Global error boundary for React components
- Toast notifications for user feedback
- Retry mechanisms for failed API calls
- Graceful degradation for missing data layers

### Backend Error Handling
```python
class APIError(Exception):
    def __init__(self, message: str, status_code: int = 400):
        self.message = message
        self.status_code = status_code

@app.errorhandler(APIError)
def handle_api_error(error):
    return jsonify({'error': error.message}), error.status_code
```

### Data Processing Error Handling
- Validation of shapefile integrity before processing
- Fallback to default values for missing data points
- Logging of processing errors for debugging
- User notification of data quality issues

## Testing Strategy

### Frontend Testing
- Unit tests with Jest and React Testing Library
- Component integration tests for GIS dashboard
- E2E tests with Cypress for critical user flows
- Visual regression tests for map rendering

### Backend Testing
```python
# Unit tests for core services
class TestDataProcessor(unittest.TestCase):
    def test_shapefile_validation(self):
        # Test valid and invalid shapefiles
        pass
    
    def test_data_categorization(self):
        # Test automatic categorization logic
        pass

class TestMLService(unittest.TestCase):
    def test_suitability_prediction(self):
        # Test ML model predictions
        pass
```

### Integration Testing
- API endpoint testing with pytest
- Database integration tests
- File upload and processing pipeline tests
- External API integration tests (mocked)

### Performance Testing
- Load testing for large shapefile processing
- GIS rendering performance benchmarks
- Database query optimization testing
- Memory usage monitoring for ML operations

## Security Considerations

### Authentication & Authorization
- JWT tokens for session management
- Role-based access control for different user types
- Input validation and sanitization
- Rate limiting for API endpoints

### Data Security
- Secure file upload validation
- SQL injection prevention with parameterized queries
- XSS protection with content security policies
- HTTPS enforcement for production deployment

### Privacy & Compliance
- User data anonymization options
- Audit logging for data access
- GDPR compliance for user data handling
- Secure deletion of uploaded files when requested