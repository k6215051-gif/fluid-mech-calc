# Fluid Mechanics Lab Calculator

An engineering laboratory calculation, plotting, and reporting platform built for B.Tech Aerospace Engineering students.

## Tech Stack

- **React 18 + TypeScript + Vite**
- **Tailwind CSS** (Light ivory, white, and gold engineering theme)
- **React Router**
- **Recharts** (Interactive observation-driven plots)
- **KaTeX** (Mathematical equation and substituted-step rendering)
- **jsPDF + jspdf-autotable** (Downloadable PDF laboratory reports + Print + CSV)
- **LocalStorage** (Persistent per-experiment observations, history, JSON backup/restore)
- **Vitest** (Unit tests for all calculation modules)

## Covered Modules

1. **Pipe Flow**: Major Losses (27 / 19 / 15 mm pipes, Darcy-Fanning `f`, `Re`, laminar/smooth/rough correlations), Minor Losses (9 fittings & valves).
2. **Flow Measurement**: Venturimeter, Orifice Meter, Flow Nozzle (`d2/d1`, `Qth`, `Qa`, `Cd`), V-Notch (`θ = 60°` default), Rectangular Notch (`L = 150 mm` default).
3. **Impact of Jet**: Flat Vane, Inclined Vane (`θ = 60°` default), Hemispherical Vane (`6 / 8 / 10 mm` nozzles, forces in `kgf`, `Ci`).
4. **Machines**: Single-Stage Centrifugal Pump, Multi-Stage Pump (`P2`, no `Ns`), Reciprocating Pump, Two-Stage Air Compressor (`98066.5 Pa` per `kg/cm²`, `W = 12.684`, optional `101.325 kPa` atmospheric reference), Centrifugal Air Blower (25%–100% gate openings).
5. **Demonstrations**: Hele-Shaw Flow Visualization (interactive educational streamline schematic, apparatus & working principle).
6. **Reference**: Reynolds Number Calculator (Lab `2000/4000` & ANSYS `2100/4000` regime limits, `ν`, `16/Re`, `L/D`) and searchable Formula Library.
7. **Observation History, Reports & Settings**: Multi-run observation table (add, edit, delete, compare, CSV export), PDF report generation, and JSON backup/restore.

## Project Structure

```text
src/
├── calculations/       # Pure TypeScript calculation modules + Vitest suites
├── components/         # Layout, KaTeX formula accordions, observation table, charts, Hele-Shaw SVG
├── pages/              # Dashboard, Experiment, Hele-Shaw, Formula Library, History, Reports, Settings
├── registry/           # Central experiment & formula library registries
├── storage/            # LocalStorage persistence & JSON backup/restore
├── types/              # Shared TypeScript interfaces
└── utils/              # CSV and PDF report exporters
```

## Scripts

```bash
npm install
npm test        # Run Vitest unit tests
npm run dev     # Start local development server
npm run build   # Type-check and create production build in dist/
```
