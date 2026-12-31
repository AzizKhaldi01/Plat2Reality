import os
import sys
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi import HTTPException

from api.floorplan import build_3d_model as b


class GeminiKeyTest(unittest.TestCase):
    def test_missing_key_is_reported(self):
        with mock.patch.dict(os.environ, {}, clear=True):
            with self.assertRaises(HTTPException) as ctx:
                b.configure_gemini()
        self.assertIn("GOOGLE_API_KEY", ctx.exception.detail)

    def test_key_comes_from_environment(self):
        with mock.patch.dict(os.environ, {"GOOGLE_API_KEY": "test-key"}):
            with mock.patch.object(b.genai, "configure") as configure:
                b.configure_gemini()
        configure.assert_called_once_with(api_key="test-key")


class BlenderPathTest(unittest.TestCase):
    def test_command_on_path_is_used(self):
        with mock.patch.object(b.shutil, "which", return_value="/usr/bin/blender"):
            with mock.patch.object(b.subprocess, "run") as run:
                b.run_blender_script("id", Path("in.json"), Path("out.glb"))
        self.assertEqual(run.call_args.args[0][0], "/usr/bin/blender")

    def test_missing_blender_is_reported(self):
        with mock.patch.object(b.shutil, "which", return_value=None):
            with self.assertRaises(HTTPException) as ctx:
                b.run_blender_script("id", Path("in.json"), Path("out.glb"))
        self.assertIn("not found", ctx.exception.detail)


if __name__ == "__main__":
    unittest.main()
