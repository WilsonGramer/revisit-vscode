#!/bin/bash -e

dir="$(mktemp -d)"

git clone https://github.com/WilsonGramer/revisit-vscode "$dir"

cd "$dir"
npm ci
npm run install-extension

rm -rf "$dir"
