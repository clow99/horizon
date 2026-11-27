## MODIFIED Requirements

### Requirement: System Preference Detection
The system SHALL use the approved dark Horizon identity for a first visit and SHALL apply an explicitly saved light or dark theme in preference to the default.

#### Scenario: Detect system preference
- **WHEN** a visitor opens Horizon without a saved light or dark theme
- **THEN** the dark navy theme is applied before hydration
- **AND** a visible theme control allows switching to light

#### Scenario: User preference overrides system
- **WHEN** a visitor returns with a saved light or dark preference
- **THEN** that preference applies to public pages and workspace screens
- **AND** blocked storage does not prevent the page from rendering or theme switching