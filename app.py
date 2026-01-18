from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
from PIL import Image
import numpy as np
from sklearn.cluster import KMeans
import io
import os

app = Flask(__name__)
CORS(app)

# Configuration
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg'}
MAX_FILE_SIZE = 5 * 1024 * 1024  # 5MB
MAX_IMAGE_WIDTH = 800

def allowed_file(filename):
    """Check if file extension is allowed"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def extract_dominant_colors(image, n_colors=3):
    """Extract dominant colors using KMeans clustering."""
    # Resize if too large
    width, height = image.size
    if width > MAX_IMAGE_WIDTH:
        ratio = MAX_IMAGE_WIDTH / width
        new_height = int(height * ratio)
        image = image.resize((MAX_IMAGE_WIDTH, new_height), Image.Resampling.LANCZOS)
    
    # Convert image to RGB if needed
    if image.mode != 'RGB':
        image = image.convert('RGB')
    
    # Flatten image to array of RGB pixels
    pixels = np.array(image).reshape(-1, 3)
    
    # Use KMeans to find dominant colors
    kmeans = KMeans(n_clusters=n_colors, random_state=42, n_init=10)
    kmeans.fit(pixels)
    
    # Get cluster centers (dominant colors)
    colors = kmeans.cluster_centers_.astype(int)
    
    # Count pixels in each cluster to determine dominance
    labels = kmeans.labels_
    cluster_counts = np.bincount(labels)
    
    # Sort colors by dominance (most pixels first)
    sorted_indices = np.argsort(cluster_counts)[::-1]
    sorted_colors = colors[sorted_indices]
    
    # Convert to hex codes
    hex_colors = ['#' + ''.join(f'{int(c):02x}' for c in color) for color in sorted_colors]
    
    return hex_colors

@app.route('/')
def index():
    """Serve the main page"""
    return render_template('index.html')

@app.route('/api/extract', methods=['POST'])
def extract_colors():
    """Extract dominant colors from uploaded image."""
    if 'image' not in request.files:
        return jsonify({'error': 'No image file provided'}), 400
    
    file = request.files['image']
    
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400
    
    if not allowed_file(file.filename):
        return jsonify({'error': 'Invalid file type. Allowed: PNG, JPG, JPEG'}), 400
    
    try:
        file_content = file.read()
        
        if len(file_content) > MAX_FILE_SIZE:
            return jsonify({'error': 'File too large. Maximum size: 5MB'}), 400
        
        image = Image.open(io.BytesIO(file_content))
        hex_colors = extract_dominant_colors(image, n_colors=3)
        
        return jsonify({
            'primary': hex_colors[0] if len(hex_colors) > 0 else None,
            'secondary': hex_colors[1] if len(hex_colors) > 1 else None,
            'tertiary': hex_colors[2] if len(hex_colors) > 2 else None,
            'colors': hex_colors
        })
    
    except Exception as e:
        return jsonify({'error': f'Image processing failed: {str(e)}'}), 422

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=False)
