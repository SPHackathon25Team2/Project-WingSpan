# Implementation Plan

- [ ] 1. Convert CSV to GeoJSON and create boundary API
  - Create utility to convert Scottish_Region_Boundaries.csv to GeoJSON format
  - Implement API endpoint to serve GeoJSON boundary data
  - Add basic validation for coordinate data
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 1.1 Create CSV to GeoJSON converter


  - Implement Python utility to convert CSV boundary data to GeoJSON
  - Use longitude/latitude coordinates for polygon creation
  - Include district metadata as GeoJSON properties
  - _Requirements: 1.1, 1.2, 1.3_



- [ ] 1.2 Create GeoJSON boundary API endpoint
  - Implement `/api/boundaries/geojson` endpoint in Flask backend
  - Serve converted GeoJSON data for map rendering
  - Add caching for processed GeoJSON data
  - _Requirements: 1.1, 1.5_

- [ ]* 1.3 Write converter unit tests
  - Test CSV to GeoJSON conversion
  - Verify coordinate data integrity
  - Check GeoJSON format validation
  - _Requirements: 1.2, 1.3, 1.4_

- [ ] 2. Create frontend boundary visualization and plotting
  - Implement BoundaryVisualizationComponent for rendering district polygons from GeoJSON
  - Add GeoJSON layer to map for boundary display


  - Create boundary styling and visual feedback
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 2.1 Implement BoundaryVisualizationComponent

  - Create React component to load and render GeoJSON boundary data
  - Add GeoJSON layer to existing map instance (MapLibre/OpenLayers)
  - Implement boundary polygon styling with stroke and fill
  - _Requirements: 2.1, 2.2, 2.3_


- [ ] 2.2 Add boundary plotting functionality
  - Fetch GeoJSON data from boundary API endpoint
  - Render all Scottish district boundaries as polygons on map
  - Ensure boundaries are visible at appropriate zoom levels
  - _Requirements: 2.1, 2.2, 2.4, 2.5_

- [ ] 2.3 Create boundary styling and interaction
  - Add visual styling for boundary polygons (stroke, fill, opacity)
  - Implement hover effects for district boundaries
  - Add proper layering so boundaries don't obscure other map features
  - _Requirements: 2.2, 2.3, 2.4_

- [ ]* 2.4 Write boundary plotting tests
  - Test GeoJSON data loading and rendering
  - Verify boundary polygon display on map
  - Check styling and interaction functionality
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [ ] 3. Implement district selection and site filtering
  - Create interactive click handlers for district boundary selection
  - Add visual feedback for selected district
  - Implement site filtering to show top 3 sites within selected district
  - _Requirements: 3.1, 3.2, 4.1, 4.2, 4.3_

- [ ] 3.1 Add district boundary click interaction
  - Implement click event handlers for GeoJSON district polygons
  - Create single district selection state management
  - Add visual highlighting for selected district boundary
  - _Requirements: 3.1, 3.2_

- [ ] 3.2 Create district information display
  - Show selected district name and metadata
  - Display district area and basic information
  - Add clear selection functionality
  - _Requirements: 3.2_

- [ ] 3.3 Implement site filtering within district
  - Filter existing wind farm sites to only show those within selected district boundary
  - Use point-in-polygon calculation to determine sites within district
  - Display only the top 3 highest-rated sites within the selected district
  - _Requirements: 4.1, 4.2, 4.3_

- [ ]* 3.4 Write district selection tests
  - Test district boundary click interactions
  - Verify site filtering within district boundaries
  - Check top 3 site selection logic
  - _Requirements: 3.1, 3.2, 4.1, 4.2, 4.3_



- [ ] 4. Implement point-in-polygon site filtering service
  - Create backend service to filter sites by district boundaries
  - Implement point-in-polygon calculations for site validation

  - Add top 3 site selection logic based on suitability scores
  - _Requirements: 4.1, 4.2, 4.3, 4.4_

- [ ] 4.1 Create site filtering service
  - Implement backend service to check if wind farm sites fall within district boundaries

  - Add point-in-polygon calculation using GeoJSON district data
  - Create API endpoint to filter sites by selected district
  - _Requirements: 4.1, 4.2_

- [ ] 4.2 Add top 3 site selection logic
  - Sort filtered sites by suitability score or ranking criteria
  - Return only the top 3 highest-rated sites within the district
  - Include site metadata and coordinates in response
  - _Requirements: 4.2, 4.3_

- [ ] 4.3 Integrate with frontend site display
  - Connect district selection with site filtering API
  - Update map to show only top 3 sites when district is selected
  - Clear site markers when no district is selected
  - _Requirements: 4.1, 4.3, 4.4_

- [x]* 4.4 Write site filtering tests

  - Test point-in-polygon calculations
  - Verify top 3 site selection logic
  - Check integration with map display
  - _Requirements: 4.1, 4.2, 4.3, 4.4_


- [ ] 5. Add visual feedback and user experience enhancements
  - Implement clear visual distinction between selected and unselected districts
  - Add loading states and user feedback during site filtering
  - Create smooth transitions and interactions
  - _Requirements: 2.3, 3.1, 3.2_


- [ ] 5.1 Enhance district boundary styling
  - Add different visual states for default, hover, and selected district boundaries
  - Implement smooth color transitions and highlighting effects
  - Ensure selected district stands out clearly from others
  - _Requirements: 2.3, 3.1_

- [ ] 5.2 Add user feedback and loading states
  - Show loading indicator while filtering sites within district
  - Display message when no sites are found in selected district
  - Add clear indication of how many sites are shown (e.g., "Top 3 sites in Highlands and Islands")
  - _Requirements: 3.2_

- [ ] 5.3 Create district selection controls
  - Add simple UI element to show currently selected district
  - Provide clear button or method to deselect district and show all sites
  - Display district name and basic info when selected

  - _Requirements: 3.2_

- [ ]* 5.4 Write user experience tests
  - Test visual feedback and styling changes
  - Verify loading states and user messages

  - Check district selection controls functionality
  - _Requirements: 2.3, 3.1, 3.2_

- [ ] 6. Final integration and testing
  - Integrate boundary plotting with existing wind farm site analysis


  - Add error handling and performance optimization
  - Test complete workflow from boundary display to site filtering

  - _Requirements: 1.5, 2.4, 2.5, 5.4_

- [ ] 6.1 Complete integration with existing system
  - Ensure boundary plotting works with current map components
  - Integrate district-based site filtering with existing site analysis workflow
  - Maintain compatibility with other map layers and features
  - _Requirements: 2.4, 2.5_

- [ ] 6.2 Add error handling and optimization
  - Implement error handling for GeoJSON loading failures
  - Add performance optimization for boundary rendering
  - Create fallback mechanisms for missing boundary data
  - _Requirements: 1.5, 2.4_

- [ ] 6.3 Final workflow testing
  - Test complete user workflow: view boundaries → select district → see top 3 sites
  - Verify boundary plotting displays all Scottish districts correctly
  - Check site filtering shows exactly 3 best sites within selected district
  - _Requirements: All requirements_

- [ ]* 6.4 Write comprehensive integration tests
  - Test end-to-end boundary plotting and site filtering workflow
  - Verify GeoJSON conversion and rendering accuracy
  - Check performance with all district boundaries and site data
  - _Requirements: All requirements_