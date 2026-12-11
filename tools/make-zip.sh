#!/bin/sh
# Makes dist/VM_Simulator.zip with the code, the tests, the README and the deliverables.
set -e
cd "$(dirname "$0")/.."
rm -rf dist && mkdir -p dist/VM_Simulator/docs
cp -r app tests README.md dist/VM_Simulator/
cp docs/Project_Report.pdf docs/Presentation.pptx docs/Demo_Video.mp4 dist/VM_Simulator/docs/
cd dist && zip -qr VM_Simulator.zip VM_Simulator && rm -rf VM_Simulator
echo "Created dist/VM_Simulator.zip"
