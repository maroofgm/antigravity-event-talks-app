import os
import shutil

def organize_files():
    # Target directories
    images_dir = "Images"
    docs_dir = "Documents"
    videos_dir = "Videos"
    
    # Map extensions to their destination folders (lowercase for case-insensitive matching)
    mapping = {
        ('.jpg', '.jpeg', '.gif'): images_dir,
        ('.txt',): docs_dir,
        ('.mp4',): videos_dir
    }
    
    # Ensure targets exist
    os.makedirs(images_dir, exist_ok=True)
    os.makedirs(docs_dir, exist_ok=True)
    os.makedirs(videos_dir, exist_ok=True)
    
    moved_files = []

    # Read current directory files (non-recursive)
    for item in os.listdir('.'):
        if os.path.isfile(item):
            item_lower = item.lower()
            for extensions, dest_folder in mapping.items():
                if item_lower.endswith(extensions):
                    src_path = item
                    dest_path = os.path.join(dest_folder, item)
                    
                    try:
                        shutil.move(src_path, dest_path)
                        moved_files.append(f"Moved: {item} -> {dest_folder}/")
                    except Exception as e:
                        moved_files.append(f"Failed to move {item}: {str(e)}")
                    break
                    
    if moved_files:
        print("\n".join(moved_files))
    else:
        print("No matching files (.jpg, .jpeg, .gif, .txt, .mp4) found in the root directory to organize.")

if __name__ == "__main__":
    organize_files()
