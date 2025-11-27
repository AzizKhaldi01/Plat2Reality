import json
from pathlib import Path

class ExportUtils:
    @staticmethod
    def export_to_glb(model_data: dict, output_path: Path) -> None:
        """Placeholder for GLB export.
        In a full implementation, this would use pygltflib or trimesh.
        """
        # For MVP, just write JSON for inspection
        with open(output_path.with_suffix('.json'), 'w') as f:
            json.dump(model_data, f, indent=2)
        # TODO: integrate actual GLB/OBJ generation

    @staticmethod
    def export_to_obj(model_data: dict, output_path: Path) -> None:
        """Placeholder for OBJ export.
        """
        with open(output_path.with_suffix('.json'), 'w') as f:
            json.dump(model_data, f, indent=2)
        # TODO: generate .obj file
