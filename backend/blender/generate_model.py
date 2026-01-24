import bpy
import json
import sys
import os
import math
import bmesh
from mathutils import Vector

# ------------------------------------------------------------------------
# UTILS
# ------------------------------------------------------------------------

def clear_scene():
    """Delete all objects in the scene"""
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete()

def create_material(name, color, roughness=0.5):
    """Create a simple principled BSDF material"""
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    bsdf = nodes.get("Principled BSDF")
    bsdf.inputs['Base Color'].default_value = color
    bsdf.inputs['Roughness'].default_value = roughness
    return mat

def extrude_mesh(mesh_obj, height):
    """Extrude a flat mesh upwards"""
    bpy.context.view_layer.objects.active = mesh_obj
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.extrude_region_move(TRANSFORM_OT_translate={"value":(0, 0, height)})
    bpy.ops.object.mode_set(mode='OBJECT')

# ------------------------------------------------------------------------
# GENERATORS
# ------------------------------------------------------------------------

def create_walls(walls_data, scale):
    """Generate walls from start/end points"""
    wall_mat = create_material("WallMat", (0.9, 0.9, 0.9, 1.0))
    
    for w in walls_data:
        start = Vector(w['start']) * scale
        end = Vector(w['end']) * scale
        thickness = w.get('thickness', 0.2) * scale
        height = w.get('height', 2.5) * scale
        
        # Calculate wall vector and rotation
        direction = end - start
        length = direction.length
        angle = math.atan2(direction.y, direction.x)
        
        # Create cube for wall
        bpy.ops.mesh.primitive_cube_add(size=1)
        wall = bpy.context.active_object
        wall.name = "Wall"
        
        # Scale to dimensions
        wall.scale = (length, thickness, height)
        
        # Position (center of cube is origin)
        midpoint = (start + end) / 2
        wall.location = (midpoint.x, midpoint.y, height / 2)
        
        # Rotate
        wall.rotation_euler.z = angle
        
        # Apply material
        wall.data.materials.append(wall_mat)

def create_floor(rooms_data, scale):
    """Generate floor meshes from room polygons"""
    floor_mat = create_material("FloorMat", (0.8, 0.7, 0.6, 1.0))
    
    for room in rooms_data:
        points = [Vector(p) * scale for p in room['polygon']]
        
        # Create mesh from points
        mesh = bpy.data.meshes.new(name=f"Floor_{room.get('name', 'Room')}")
        obj = bpy.data.objects.new(mesh.name, mesh)
        bpy.context.collection.objects.link(obj)
        
        # Create bmesh to build geometry
        bm = bmesh.new()
        
        # Add vertices
        verts = [bm.verts.new((p.x, p.y, 0)) for p in points]
        
        # Create face
        try:
            bm.faces.new(verts)
        except ValueError:
            # Handle complex polygons if needed
            pass
            
        bm.to_mesh(mesh)
        bm.free()
        
        # Extrude slightly down
        obj.location.z = 0.01 # Just above zero
        obj.data.materials.append(floor_mat)

def create_doors(doors_data, scale):
    """Create door cutouts (booleans) and frames"""
    # This is a simplified implementation. 
    # In a full version, we would use boolean modifiers on intersecting walls.
    # For now, we'll place door placeholders.
    
    door_mat = create_material("DoorMat", (0.4, 0.2, 0.1, 1.0))
    
    for d in doors_data:
        pos = Vector(d['position']) * scale
        width = d.get('width', 0.9) * scale
        height = 2.0 * scale # Standard door height
        
        bpy.ops.mesh.primitive_cube_add(size=1)
        door = bpy.context.active_object
        door.name = "Door"
        door.scale = (width, 0.1 * scale, height)
        door.location = (pos.x, pos.y, height / 2)
        door.data.materials.append(door_mat)

def create_windows(windows_data, scale):
    """Create window placeholders"""
    win_mat = create_material("WindowMat", (0.7, 0.8, 1.0, 0.5), roughness=0.1)
    
    for w in windows_data:
        pos = Vector(w['position']) * scale
        length = w.get('length', 1.0) * scale
        height = 1.2 * scale
        sill_height = 0.9 * scale
        
        bpy.ops.mesh.primitive_cube_add(size=1)
        win = bpy.context.active_object
        win.name = "Window"
        win.scale = (length, 0.1 * scale, height)
        win.location = (pos.x, pos.y, sill_height + height / 2)
        win.data.materials.append(win_mat)

# ------------------------------------------------------------------------
# MAIN
# ------------------------------------------------------------------------

def main():
    # Get args (after "--")
    argv = sys.argv
    try:
        index = argv.index("--") + 1
    except ValueError:
        print("Error: Arguments must be separated by '--'")
        return

    json_path = argv[index]
    output_path = argv[index + 1]
    
    print(f"Loading JSON from: {json_path}")
    
    with open(json_path, 'r') as f:
        data = json.load(f)
        
    # Clear default cube/cam/light
    clear_scene()
    
    # Setup scene
    scale_factor = 1.0 / data.get('metadata', {}).get('scale', 50.0) # Convert pixels to meters
    
    # Generate geometry
    if 'walls' in data:
        create_walls(data['walls'], scale_factor)
        
    if 'rooms' in data:
        create_floor(data['rooms'], scale_factor)
        
    if 'doors' in data:
        create_doors(data['doors'], scale_factor)
        
    if 'windows' in data:
        create_windows(data['windows'], scale_factor)
        
    # Add light
    bpy.ops.object.light_add(type='SUN', location=(10, 10, 10))
    
    # Export
    print(f"Exporting to: {output_path}")
    bpy.ops.export_scene.gltf(filepath=output_path, export_format='GLB')
    print("Done!")

if __name__ == "__main__":
    main()
