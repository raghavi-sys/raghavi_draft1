# get_node.py - Automatically downloads and sets up portable Node.js for local development

import os
import urllib.request
import zipfile
import shutil

NODE_VERSION = "v20.13.1"
ZIP_URL = f"https://nodejs.org/dist/{NODE_VERSION}/node-{NODE_VERSION}-win-x64.zip"
TARGET_ZIP = "node_portable.zip"
EXTRACT_DIR = "node_temp"
FINAL_DIR = "node_portable"

def download_node():
    if os.path.exists(FINAL_DIR):
        print(f"Portable Node.js is already set up in ./{FINAL_DIR}")
        return True

    print(f"Downloading portable Node.js {NODE_VERSION} from {ZIP_URL}...")
    try:
        # User-agent header to avoid blocking
        req = urllib.request.Request(
            ZIP_URL, 
            headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}
        )
        with urllib.request.urlopen(req) as response, open(TARGET_ZIP, 'wb') as out_file:
            shutil.copyfileobj(response, out_file)
        print("Download complete. Extracting files...")
        
        # Extract zip
        with zipfile.ZipFile(TARGET_ZIP, 'r') as zip_ref:
            zip_ref.extractall(EXTRACT_DIR)
            
        # Locate the subfolder
        extracted_folder = f"node-{NODE_VERSION}-win-x64"
        source_path = os.path.join(EXTRACT_DIR, extracted_folder)
        
        if os.path.exists(source_path):
            shutil.move(source_path, FINAL_DIR)
            print(f"Portable Node.js successfully installed in ./{FINAL_DIR}")
        else:
            print("Error: Extracted folder structure was not as expected.")
            return False
            
        # Clean up
        if os.path.exists(TARGET_ZIP):
            os.remove(TARGET_ZIP)
        if os.path.exists(EXTRACT_DIR):
            shutil.rmtree(EXTRACT_DIR)
            
        # Create shortcut batch files for easy CLI commands
        create_shortcuts()
        return True
    except Exception as e:
        print(f"Failed to setup portable Node.js: {e}")
        return False

def create_shortcuts():
    # npm.bat
    with open("npm.bat", "w") as f:
        f.write(f"@echo off\n")
        f.write(f'"%~dp0{FINAL_DIR}\\npm.cmd" %*\n')
    
    # npx.bat
    with open("npx.bat", "w") as f:
        f.write(f"@echo off\n")
        f.write(f'"%~dp0{FINAL_DIR}\\npx.cmd" %*\n')

    # node.bat
    with open("node.bat", "w") as f:
        f.write(f"@echo off\n")
        f.write(f'"%~dp0{FINAL_DIR}\\node.exe" %*\n')
        
    print("Created command shortcuts: ./npm.bat, ./npx.bat, and ./node.bat")

if __name__ == "__main__":
    download_node()
