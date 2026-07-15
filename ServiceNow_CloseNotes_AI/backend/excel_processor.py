import pandas as pd
import numpy as np
import random
import os

def create_bad_close_notes(row):
    types = [
        "Restarted service. Issue fixed.",
        "Resolved.",
        "Working now.",
        "Application restarted successfully.",
        "Investigated issue.",
        "Database issue occurred. Fixed.",
        "Oracle problem.",
        "Restarted server and closing ticket."
    ]
    return random.choice(types)

def create_partially_good_close_notes(row):
    # Good analysis, missing doc or related records
    original = str(row['Close Notes'])
    if "KB-" in original:
        return original.split("3. Doc Used:")[0] + "\nMissing documentation and related records."
    return original + "\nMissing some details."

def generate_synthetic_base_data(num_records=1000):
    engineers = ["John Smith", "Jane Doe", "Raj Kumar", "Alice Johnson", "Bob Brown"]
    groups = ["Integration Support L1", "Integration Support L2", "Integration Support L3"]
    
    data = {
        "INC Number": [f"INC{str(i).zfill(7)}" for i in range(1, num_records + 1)],
        "Opened Date": pd.date_range(start='1/1/2025', periods=num_records, freq='H'),
        "Closed Date": pd.date_range(start='1/2/2025', periods=num_records, freq='H'),
        "Assignment Group": [random.choice(groups) for _ in range(num_records)],
        "Resolved By": [random.choice(engineers) for _ in range(num_records)],
        "Environment": ["Production"] * num_records,
        "Priority": [random.choice(["P1", "P2", "P3", "P4"]) for _ in range(num_records)],
        "Description": ["Application slowness reported"] * num_records,
        "Root Cause": ["Identified DB lock"] * num_records,
        "Close Notes": [
            "1. Analysis/Root Cause:\nEMS queue reached maximum depth because downstream Oracle database connectivity was interrupted.\n\n2. Resolution/Flow State:\nDatabase connectivity was restored. Stuck messages were reprocessed successfully.\n\n3. Doc Used:\nKB-EMS-1023\n\n4. Related Records:\nPRB000421"
        ] * num_records
    }
    return pd.DataFrame(data)

def process_excel(input_path: str, output_path: str):
    if not os.path.exists(input_path):
        print(f"Input file {input_path} not found. Generating synthetic base data...")
        df = generate_synthetic_base_data(1000)
    else:
        df = pd.read_excel(input_path)
    
    # Add Actual_Category column
    n = len(df)
    categories = ['Good'] * int(n * 0.60) + ['Bad'] * int(n * 0.25) + ['Partially Good'] * (n - int(n * 0.60) - int(n * 0.25))
    random.shuffle(categories)
    df['Actual_Category'] = categories

    # Modify Close Notes based on category
    for index, row in df.iterrows():
        cat = row['Actual_Category']
        if cat == 'Bad':
            df.at[index, 'Close Notes'] = create_bad_close_notes(row)
        elif cat == 'Partially Good':
            df.at[index, 'Close Notes'] = create_partially_good_close_notes(row)
            
    # Ensure output dir exists
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    df.to_excel(output_path, index=False)
    print(f"Processed data saved to {output_path}")

if __name__ == "__main__":
    process_excel("../data/ServiceNow_INC_Dump_1000.xlsx", "../data/output.xlsx")
