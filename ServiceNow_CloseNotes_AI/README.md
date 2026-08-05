# ServiceNow Close Notes Data Quality Engine

This enterprise application evaluates the quality of ServiceNow incident close notes using Open Source LLMs running locally via Ollama. It categorizes notes, scores them, and provides recommendations for improvement via a modern HTML5/JS dashboard.

## Architecture
- **Backend**: Python FastAPI
- **Frontend**: Vanilla HTML5 + CSS3 + JavaScript (No build step required)
- **LLM Engine**: Local Ollama (configurable model e.g., llama3.1)
- **Data Processor**: Pandas & Openpyxl

## Prerequisites
- Python 3.9+
- [Ollama](https://ollama.com/) installed and running locally

## Installation

1. Clone or download the repository to your local machine.
2. Install the required Python packages:
   ```bash
   pip install -r requirements.txt
   ```
3. Pull your preferred Ollama model (llama3.1 is the default in config.yaml):
   ```bash
   ollama pull llama3.1
   ```

## Generating the Dataset
To artificially create a test dataset with bad/Needs Improvement/good close notes (or to process an existing one):
```bash
cd backend
python excel_processor.py
```
This will read from `data/input.xlsx` and output to `data/output.xlsx`. If the input file doesn't exist, it will synthesize 1000 records.

## Running the Application

Since the frontend is served as static files by FastAPI, you only need one terminal window.

**Start the Application:**
```bash
cd backend
uvicorn app:app --reload
```
*The backend API and the frontend dashboard will be available at http://localhost:8000*

## Usage
1. Open http://localhost:8000 in your browser.
2. Use the "Upload Data" page to upload your `output.xlsx` (or any valid ServiceNow export).
3. The backend will evaluate the records using the configured LLM and rule-based scoring engine.
4. Explore the dashboard to view aggregations, drill down into specific incidents, and see the AI's recommendations.
