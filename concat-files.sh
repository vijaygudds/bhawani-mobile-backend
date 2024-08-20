#!/bin/bash

# Default directory and output file
DEFAULT_DIRECTORY="."
DEFAULT_OUTPUT_FILE="concatenated_code.txt"

# Directory containing the files to concatenate (defaults to current directory)
DIRECTORY=${1:-$DEFAULT_DIRECTORY}

# Output file (defaults to concatenated_code.txt)
OUTPUT_FILE=${2:-$DEFAULT_OUTPUT_FILE}

# Directories and files to exclude (now using regex patterns)
EXCLUDE_PATTERNS=(
    "^\.venv"
    "^\.env"
    "^data.*"  # Excludes all directories starting with "data"
    "^tests"
    "^\.gitignore$"
    "^node_modules"
    "^dist"
    "^app_structure\.json$"
    "^VSCodeSnippet"
    "^concatenate_files\.sh$"
    "^concatenated_code\.txt$"
    "^kerykeion\.documentation\.txt$"
    "^poetry\.lock$"
    "^poetry\.toml$"
    "^README\.md$"
    "^dist"
    "^__pycache__"
    "^best_model\.pth$"
    ".*\.joblib$"  # Excludes all files with .joblib extension
    ".*\._py$"  # Excludes all files with ._py extension
    ".*\.csv$" #    exclude all csv files
    "^.cache" #   exclude all files starting with
    ".cache" #   exclude all files starting with
    ".*\.sh$" #  exclude all shell files

)

# Function to check if a directory or file should be excluded
should_exclude() {
    local item=$1
    for pattern in "${EXCLUDE_PATTERNS[@]}"; do
        if [[ "$item" =~ $pattern ]]; then
            return 0
        fi
    done
    return 1
}

# Create or empty the output file
> "$OUTPUT_FILE"

# Function to process a directory
process_directory() {
    local current_dir=$1
    local indent=$2

    # Print the directory structure
    echo "${indent}${current_dir}/" >> "$OUTPUT_FILE"

    # Process each item in the directory
    for item in "$current_dir"/*; do
        local basename=$(basename "$item")
        if [ -d "$item" ]; then
            # Check if the directory should be excluded
            if ! should_exclude "$basename"; then
                process_directory "$item" "  $indent"
            fi
        elif [ -f "$item" ]; then
            # Check if the file should be excluded
            if ! should_exclude "$basename"; then
                # Print the filename and its content
                echo "  ${indent}File: ${item#$DIRECTORY/}" >> "$OUTPUT_FILE"
                echo "  ${indent}Content:" >> "$OUTPUT_FILE"
                echo "" >> "$OUTPUT_FILE"
                echo "Processing file: $item"
                sed "s/^/  $indent/" "$item" >> "$OUTPUT_FILE" || echo "Error processing file: $item"
                echo "" >> "$OUTPUT_FILE"
                echo "  ${indent}====" >> "$OUTPUT_FILE"
                echo "" >> "$OUTPUT_FILE"
            fi
        fi
    done
}

# Start processing from the root directory
process_directory "$DIRECTORY" ""

echo "All files have been concatenated into $OUTPUT_FILE."
