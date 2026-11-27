## ADDED Requirements

### Requirement: Public product presentation
The system SHALL provide a public homepage, features page, template library, field guide, and supporting pages with accurate descriptions of current functionality.

#### Scenario: Visitor explores the product
- **WHEN** a visitor opens the public website without signing in
- **THEN** they can understand the launch workflow and reach an editable demo
- **AND** template names and counts match the configured launch types
- **AND** availability and integration pages do not assert unmeasured uptime or a public integration API

### Requirement: Isolated editable demonstration
The system SHALL offer anonymous dashboard and table demo routes sharing the real product screens with a browser-local data adapter.

#### Scenario: Visitor edits sample projects
- **WHEN** a visitor changes projects or tasks in the demo
- **THEN** changes remain in the current browser tab and survive navigation and refresh
- **AND** no authenticated project, task, profile, or authentication request is made
- **AND** reset restores the fictional fixtures and clears open editors

### Requirement: Consistent accessible presentation
The system SHALL present public pages and workspace screens with coherent responsive styling and saved light/dark themes.

#### Scenario: Visitor changes theme or uses a keyboard
- **WHEN** a visitor changes theme or navigates interactive controls with a keyboard
- **THEN** the selected theme is applied consistently and persisted when storage is available
- **AND** keyboard focus remains visible and reduced-motion preferences are respected
