#!/usr/bin/env python3
"""
Rerun Service - HTTP API wrapper for Rerun SDK

This service provides an HTTP API to interact with Rerun SDK from web applications.
It handles data logging, recording management, and viewer integration.
"""

import os
import json
import uuid
import logging
import threading
from datetime import datetime
from pathlib import Path
from typing import Dict, Any, Optional, List
from dataclasses import dataclass, asdict
import base64

try:
    import rerun as rr
    import numpy as np
    from flask import Flask, request, jsonify
    from flask_cors import CORS
except ImportError as e:
    print(f"Required dependencies not installed: {e}")
    print("Install with: pip install rerun-sdk flask flask-cors numpy")
    exit(1)

# Configure logging
logging.basicConfig(
    level=os.environ.get('RERUN_LOG_LEVEL', 'INFO'),
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@dataclass
class RecordingSession:
    id: str
    app_name: str
    created_at: datetime
    is_active: bool
    file_path: Optional[str] = None
    viewer_spawned: bool = False

class RerunServiceError(Exception):
    """Custom exception for Rerun service errors"""
    pass

class RerunService:
    def __init__(self):
        self.sessions: Dict[str, RecordingSession] = {}
        self.current_session_id: Optional[str] = None
        self.data_dir = Path(os.environ.get('RERUN_DATA_DIR', './data/recordings'))
        self.data_dir.mkdir(parents=True, exist_ok=True)
        self.lock = threading.Lock()
        
    def init_recording(self, app_name: str, spawn_viewer: bool = True, 
                      save_to_file: bool = True, file_name: Optional[str] = None,
                      viewer_port: int = 9876) -> Dict[str, Any]:
        """Initialize a new Rerun recording session"""
        try:
            with self.lock:
                # Stop existing session if any
                if self.current_session_id:
                    self._stop_current_session()
                
                session_id = str(uuid.uuid4())
                
                # Initialize Rerun
                if spawn_viewer:
                    rr.init(app_name, spawn=True)
                    viewer_spawned = True
                    viewer_url = f"http://localhost:{viewer_port}"
                else:
                    rr.init(app_name)
                    viewer_spawned = False
                    viewer_url = None
                
                # Set up file saving if requested
                file_path = None
                if save_to_file:
                    if not file_name:
                        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
                        file_name = f"{app_name}_{timestamp}.rrd"
                    
                    file_path = self.data_dir / file_name
                    rr.save(str(file_path))
                
                # Create session
                session = RecordingSession(
                    id=session_id,
                    app_name=app_name,
                    created_at=datetime.now(),
                    is_active=True,
                    file_path=str(file_path) if file_path else None,
                    viewer_spawned=viewer_spawned
                )
                
                self.sessions[session_id] = session
                self.current_session_id = session_id
                
                logger.info(f"Initialized recording session: {app_name} (ID: {session_id})")
                
                return {
                    "success": True,
                    "sessionId": session_id,
                    "viewerUrl": viewer_url
                }
                
        except Exception as e:
            logger.error(f"Failed to initialize recording: {e}")
            raise RerunServiceError(f"Failed to initialize recording: {str(e)}")
    
    def log_image(self, entity_path: str, image_data: str, width: int, height: int,
                  channels: int, timeline: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Log an image to Rerun"""
        try:
            if not self.current_session_id:
                raise RerunServiceError("No active recording session")
            
            # Decode base64 image data
            image_bytes = base64.b64decode(image_data)
            image_array = np.frombuffer(image_bytes, dtype=np.uint8)
            
            # Reshape based on channels
            if channels == 1:
                image_array = image_array.reshape((height, width))
            elif channels == 3:
                image_array = image_array.reshape((height, width, 3))
            elif channels == 4:
                image_array = image_array.reshape((height, width, 4))
            else:
                raise RerunServiceError(f"Unsupported number of channels: {channels}")
            
            # Set timeline if provided
            if timeline:
                if timeline['name'] == 'sim_time':
                    rr.set_time_seconds(timeline['name'], timeline['value'])
                else:
                    rr.set_time_sequence(timeline['name'], timeline['value'])
            
            # Log image
            rr.log(entity_path, rr.Image(image_array))
            
            logger.debug(f"Logged image to {entity_path}")
            return {"success": True}
            
        except Exception as e:
            logger.error(f"Failed to log image: {e}")
            raise RerunServiceError(f"Failed to log image: {str(e)}")
    
    def log_points3d(self, entity_path: str, positions: List[List[float]],
                     colors: Optional[List[List[int]]] = None,
                     radii: Optional[List[float]] = None,
                     class_ids: Optional[List[int]] = None,
                     timeline: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Log 3D points to Rerun"""
        try:
            if not self.current_session_id:
                raise RerunServiceError("No active recording session")
            
            # Convert to numpy arrays
            positions_array = np.array(positions, dtype=np.float32)
            
            kwargs = {"positions": positions_array}
            
            if colors:
                kwargs["colors"] = np.array(colors, dtype=np.uint8)
            
            if radii:
                kwargs["radii"] = np.array(radii, dtype=np.float32)
            
            if class_ids:
                kwargs["class_ids"] = np.array(class_ids, dtype=np.uint32)
            
            # Set timeline if provided
            if timeline:
                if timeline['name'] == 'sim_time':
                    rr.set_time_seconds(timeline['name'], timeline['value'])
                else:
                    rr.set_time_sequence(timeline['name'], timeline['value'])
            
            # Log points
            rr.log(entity_path, rr.Points3D(**kwargs))
            
            logger.debug(f"Logged {len(positions)} points to {entity_path}")
            return {"success": True}
            
        except Exception as e:
            logger.error(f"Failed to log 3D points: {e}")
            raise RerunServiceError(f"Failed to log 3D points: {str(e)}")
    
    def log_transform3d(self, entity_path: str, translation: List[float],
                       rotation: Optional[Dict[str, List[float]]] = None,
                       scale: Optional[List[float]] = None,
                       timeline: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Log a 3D transform to Rerun"""
        try:
            if not self.current_session_id:
                raise RerunServiceError("No active recording session")
            
            kwargs = {"translation": translation}
            
            if rotation:
                if "quaternion" in rotation:
                    # Convert from [x,y,z,w] to [w,x,y,z] (Rerun format)
                    quat = rotation["quaternion"]
                    kwargs["rotation"] = rr.Quaternion(xyzw=[quat[0], quat[1], quat[2], quat[3]])
                elif "axisAngle" in rotation:
                    axis_angle = rotation["axisAngle"]
                    kwargs["rotation"] = rr.RotationAxisAngle(
                        axis=[axis_angle[0], axis_angle[1], axis_angle[2]],
                        angle=axis_angle[3]
                    )
            
            if scale:
                kwargs["scale"] = scale
            
            # Set timeline if provided
            if timeline:
                if timeline['name'] == 'sim_time':
                    rr.set_time_seconds(timeline['name'], timeline['value'])
                else:
                    rr.set_time_sequence(timeline['name'], timeline['value'])
            
            # Log transform
            rr.log(entity_path, rr.Transform3D(**kwargs))
            
            logger.debug(f"Logged transform to {entity_path}")
            return {"success": True}
            
        except Exception as e:
            logger.error(f"Failed to log 3D transform: {e}")
            raise RerunServiceError(f"Failed to log 3D transform: {str(e)}")
    
    def set_timeline(self, name: str, value: float) -> Dict[str, Any]:
        """Set timeline for subsequent logs"""
        try:
            if name == 'sim_time':
                rr.set_time_seconds(name, value)
            else:
                rr.set_time_sequence(name, int(value))
            
            return {"success": True}
            
        except Exception as e:
            logger.error(f"Failed to set timeline: {e}")
            raise RerunServiceError(f"Failed to set timeline: {str(e)}")
    
    def save_recording(self, file_name: Optional[str] = None) -> Dict[str, Any]:
        """Save current recording to file"""
        try:
            if not self.current_session_id:
                raise RerunServiceError("No active recording session")
            
            session = self.sessions[self.current_session_id]
            
            if not file_name:
                timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
                file_name = f"{session.app_name}_{timestamp}.rrd"
            
            file_path = self.data_dir / file_name
            rr.save(str(file_path))
            
            # Update session
            session.file_path = str(file_path)
            
            logger.info(f"Saved recording to {file_path}")
            return {
                "success": True,
                "filePath": str(file_path)
            }
            
        except Exception as e:
            logger.error(f"Failed to save recording: {e}")
            raise RerunServiceError(f"Failed to save recording: {str(e)}")
    
    def list_recordings(self) -> List[Dict[str, Any]]:
        """List all saved recordings"""
        try:
            recordings = []
            
            for file_path in self.data_dir.glob("*.rrd"):
                stat = file_path.stat()
                recordings.append({
                    "id": file_path.stem,
                    "name": file_path.name,
                    "filePath": str(file_path),
                    "createdAt": datetime.fromtimestamp(stat.st_ctime).isoformat(),
                    "sizeBytes": stat.st_size
                })
            
            return sorted(recordings, key=lambda x: x["createdAt"], reverse=True)
            
        except Exception as e:
            logger.error(f"Failed to list recordings: {e}")
            raise RerunServiceError(f"Failed to list recordings: {str(e)}")
    
    def get_viewer_url(self) -> Dict[str, Any]:
        """Get viewer URL for current session"""
        if not self.current_session_id:
            raise RerunServiceError("No active recording session")
        
        session = self.sessions[self.current_session_id]
        if session.viewer_spawned:
            return {"viewerUrl": f"http://localhost:9876"}
        else:
            raise RerunServiceError("Viewer not spawned for current session")
    
    def stop_recording(self) -> Dict[str, Any]:
        """Stop current recording session"""
        try:
            with self.lock:
                return self._stop_current_session()
                
        except Exception as e:
            logger.error(f"Failed to stop recording: {e}")
            raise RerunServiceError(f"Failed to stop recording: {str(e)}")
    
    def _stop_current_session(self) -> Dict[str, Any]:
        """Internal method to stop current session"""
        if not self.current_session_id:
            return {"success": True}  # Already stopped
        
        session = self.sessions[self.current_session_id]
        session.is_active = False
        
        logger.info(f"Stopped recording session: {session.app_name} (ID: {session.id})")
        
        self.current_session_id = None
        return {"success": True}
    
    def get_health(self) -> Dict[str, Any]:
        """Get service health status"""
        return {
            "status": "healthy",
            "version": rr.__version__ if hasattr(rr, '__version__') else "unknown",
            "activeSessions": len([s for s in self.sessions.values() if s.is_active]),
            "totalSessions": len(self.sessions)
        }

# Flask application
app = Flask(__name__)
CORS(app)  # Enable CORS for web app integration

# Initialize Rerun service
rerun_service = RerunService()

@app.errorhandler(RerunServiceError)
def handle_rerun_error(error):
    return jsonify({"error": str(error)}), 500

@app.errorhandler(Exception)
def handle_generic_error(error):
    logger.error(f"Unexpected error: {error}")
    return jsonify({"error": "Internal server error"}), 500

@app.route('/api/health', methods=['GET'])
def health():
    return jsonify(rerun_service.get_health())

@app.route('/api/init', methods=['POST'])
def init_recording():
    data = request.get_json()
    app_name = data.get('appName')
    spawn_viewer = data.get('spawnViewer', True)
    save_to_file = data.get('saveToFile', True)
    file_name = data.get('fileName')
    viewer_port = data.get('viewerPort', 9876)
    
    if not app_name:
        return jsonify({"error": "appName is required"}), 400
    
    result = rerun_service.init_recording(
        app_name, spawn_viewer, save_to_file, file_name, viewer_port
    )
    return jsonify(result)

@app.route('/api/log/image', methods=['POST'])
def log_image():
    data = request.get_json()
    result = rerun_service.log_image(
        data['entityPath'],
        data['imageData'],
        data['width'],
        data['height'],
        data['channels'],
        data.get('timeline')
    )
    return jsonify(result)

@app.route('/api/log/points3d', methods=['POST'])
def log_points3d():
    data = request.get_json()
    result = rerun_service.log_points3d(
        data['entityPath'],
        data['positions'],
        data.get('colors'),
        data.get('radii'),
        data.get('classIds'),
        data.get('timeline')
    )
    return jsonify(result)

@app.route('/api/log/transform3d', methods=['POST'])
def log_transform3d():
    data = request.get_json()
    result = rerun_service.log_transform3d(
        data['entityPath'],
        data['translation'],
        data.get('rotation'),
        data.get('scale'),
        data.get('timeline')
    )
    return jsonify(result)

@app.route('/api/timeline', methods=['POST'])
def set_timeline():
    data = request.get_json()
    result = rerun_service.set_timeline(data['name'], data['value'])
    return jsonify(result)

@app.route('/api/save', methods=['POST'])
def save_recording():
    data = request.get_json()
    result = rerun_service.save_recording(data.get('fileName'))
    return jsonify(result)

@app.route('/api/recordings', methods=['GET'])
def list_recordings():
    recordings = rerun_service.list_recordings()
    return jsonify(recordings)

@app.route('/api/viewer-url', methods=['GET'])
def get_viewer_url():
    result = rerun_service.get_viewer_url()
    return jsonify(result)

@app.route('/api/stop', methods=['POST'])
def stop_recording():
    result = rerun_service.stop_recording()
    return jsonify(result)

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 8080))
    host = os.environ.get('HOST', '127.0.0.1')
    debug = os.environ.get('DEBUG', 'false').lower() == 'true'
    
    logger.info(f"Starting Rerun service on {host}:{port}")
    logger.info(f"Data directory: {rerun_service.data_dir}")
    
    app.run(host=host, port=port, debug=debug)