#!/bin/sh
# Builds the app for the iPhone simulator. Everything it makes stays in .build here.
cd "$(dirname "$0")" && xcodebuild -project ios/BarspinBay.xcodeproj -scheme BarspinBay -configuration "${1:-Debug}" -destination 'generic/platform=iOS Simulator' -derivedDataPath .build/dd CODE_SIGNING_ALLOWED=NO build 2>&1 | grep -E " error|BUILD"
