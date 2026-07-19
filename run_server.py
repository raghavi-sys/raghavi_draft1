# run_server.py - Automatic environment setup and launcher for SCE Fresher Hub

import os
import sys
import subprocess
import venv

def setup_venv():
    """Create virtual environment and install dependencies if they are missing."""
    project_dir = os.path.dirname(os.path.abspath(__file__))
    venv_dir = os.path.join(project_dir, "venv")
    
    # 1. Create venv if not exists
    if not os.path.exists(venv_dir):
        print(f"Creating Python virtual environment in {venv_dir}...")
        venv.create(venv_dir, with_pip=True)
        print("Virtual environment created.")
    
    # Determine python and pip executables in the venv
    if sys.platform == "win32":
        python_exe = os.path.join(venv_dir, "Scripts", "python.exe")
        pip_exe = os.path.join(venv_dir, "Scripts", "pip.exe")
    else:
        python_exe = os.path.join(venv_dir, "bin", "python")
        pip_exe = os.path.join(venv_dir, "bin", "pip")

    # 2. Setup default .env file if it doesn't exist
    env_file = os.path.join(project_dir, ".env")
    if not os.path.exists(env_file):
        print("Creating default .env file...")
        with open(env_file, "w") as f:
            f.write("# SCE Fresher Hub Environment Variables\n")
            f.write("GEMINI_API_KEY=your_gemini_api_key_here\n")
            f.write("JWT_SECRET=super-secret-neon-key-1337\n")
            f.write("PORT=5000\n")
        print("Default .env file created. Note: Please add your GEMINI_API_KEY to this file for SAARS to work.")

    # 3. Install dependencies inside the virtual environment
    dependencies = [
        "flask",
        "flask-cors",
        "flask-socketio",
        "pyjwt",
        "requests",
        "python-dotenv" # to load .env variables automatically
    ]
    
    print("Checking and installing backend dependencies...")
    # Upgrade pip first
    try:
        subprocess.check_call([python_exe, "-m", "pip", "install", "--upgrade", "pip"])
    except subprocess.CalledProcessError:
        pass
        
    subprocess.check_call([pip_exe, "install"] + dependencies)
    print("Dependencies setup complete.")
    
    return python_exe

def main():
    project_dir = os.path.dirname(os.path.abspath(__file__))
    python_exe = setup_venv()
    
    # Run server.py using the virtual environment python interpreter
    server_script = os.path.join(project_dir, "server.py")
    
    # Load .env variables manually in case system doesn't have python-dotenv yet during startup
    env_file = os.path.join(project_dir, ".env")
    env = os.environ.copy()
    if os.path.exists(env_file):
        with open(env_file) as f:
            for line in f:
                if line.strip() and not line.startswith("#"):
                    parts = line.strip().split("=", 1)
                    if len(parts) == 2:
                        env[parts[0].strip()] = parts[1].strip()

    print("\n----------------------------------------------------")
    print("Launching SCE Fresher Hub Full-Stack Server...")
    print("Navigate to http://localhost:5000 in your browser.")
    print("Press Ctrl+C to terminate.")
    print("----------------------------------------------------\n")
    
    try:
        subprocess.run([python_exe, server_script], env=env, check=True)
    except KeyboardInterrupt:
        print("\nServer terminated by user.")
    except subprocess.CalledProcessError as e:
        print(f"\nServer exited with error: {e}")

if __name__ == "__main__":
    main()
