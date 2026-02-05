/**
 * Script Input Component
 * Allows users to input and validate video generation scripts
 */

import { useState } from 'react';

// Example scripts for users to try
const EXAMPLE_SCRIPTS = {
  simple: {
    mood: 'upbeat',
    musicStyle: 'cinematic',
    scenes: [
      {
        description: 'A beautiful sunrise over mountains with birds flying',
        duration: 5,
        style: 'realistic',
        dialog: 'Welcome to a new day full of possibilities',
        speaker: 'narrator',
        transition: 'fade'
      },
      {
        description: 'A person walking through a forest path, sunlight filtering through trees',
        duration: 6,
        style: 'realistic',
        dialog: 'Every journey begins with a single step',
        speaker: 'narrator',
        transition: 'fade'
      }
    ]
  },
  dramatic: {
    mood: 'dramatic',
    musicStyle: 'orchestral',
    scenes: [
      {
        description: 'Dark stormy clouds gathering over a city skyline',
        duration: 5,
        style: 'cinematic',
        dialog: 'The storm is coming',
        speaker: 'male',
        transition: 'fade'
      },
      {
        description: 'Lightning strikes illuminating a lone figure standing on a rooftop',
        duration: 5,
        style: 'cinematic',
        dialog: 'But heroes rise when darkness falls',
        speaker: 'male',
        transition: 'dissolve'
      }
    ]
  },
  animated: {
    mood: 'upbeat',
    musicStyle: 'electronic',
    scenes: [
      {
        description: 'Colorful animated characters dancing in a vibrant cartoon world',
        duration: 6,
        style: 'cartoon',
        dialog: 'Let the fun begin!',
        speaker: 'child',
        transition: 'fade'
      }
    ]
  }
};

function ScriptInput({ onGenerate }) {
  const [scriptText, setScriptText] = useState(JSON.stringify(EXAMPLE_SCRIPTS.simple, null, 2));
  const [validationError, setValidationError] = useState(null);
  const [isValidating, setIsValidating] = useState(false);

  /**
   * Validate script JSON structure
   */
  const validateScript = (text) => {
    try {
      const script = JSON.parse(text);
      
      // Check if scenes array exists
      if (!script.scenes || !Array.isArray(script.scenes)) {
        return 'Script must contain a "scenes" array';
      }
      
      // Check if scenes array is not empty
      if (script.scenes.length === 0) {
        return 'Script must contain at least one scene';
      }
      
      // Validate each scene
      for (let i = 0; i < script.scenes.length; i++) {
        const scene = script.scenes[i];
        
        if (!scene.description || scene.description.trim().length === 0) {
          return `Scene ${i + 1} must have a description`;
        }
        
        if (scene.duration && (scene.duration < 1 || scene.duration > 30)) {
          return `Scene ${i + 1} duration must be between 1 and 30 seconds`;
        }
      }
      
      return null; // No errors
      
    } catch (error) {
      return `Invalid JSON: ${error.message}`;
    }
  };

  /**
   * Handle script text change
   */
  const handleScriptChange = (e) => {
    const text = e.target.value;
    setScriptText(text);
    
    // Clear previous validation error
    if (validationError) {
      setValidationError(null);
    }
  };

  /**
   * Load example script
   */
  const loadExample = (exampleKey) => {
    const example = EXAMPLE_SCRIPTS[exampleKey];
    setScriptText(JSON.stringify(example, null, 2));
    setValidationError(null);
  };

  /**
   * Handle form submission
   */
  const handleSubmit = (e) => {
    e.preventDefault();
    setIsValidating(true);
    
    // Validate script
    const error = validateScript(scriptText);
    
    if (error) {
      setValidationError(error);
      setIsValidating(false);
      return;
    }
    
    // Parse and submit
    try {
      const script = JSON.parse(scriptText);
      onGenerate(script);
    } catch (error) {
      setValidationError('Failed to parse script');
      setIsValidating(false);
    }
  };

  return (
    <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-2xl shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-pink-500 to-purple-600 px-6 py-4">
        <h2 className="text-2xl font-bold text-white">Create Your Video Script</h2>
        <p className="text-purple-100 mt-1">Define scenes, characters, and dialog in JSON format</p>
      </div>

      {/* Example Buttons */}
      <div className="bg-white bg-opacity-5 px-6 py-3 border-b border-white border-opacity-10">
        <div className="flex items-center space-x-2">
          <span className="text-gray-300 text-sm font-medium">Load Example:</span>
          <button
            onClick={() => loadExample('simple')}
            className="px-3 py-1 bg-blue-500 bg-opacity-30 hover:bg-opacity-50 text-white text-sm rounded-md transition"
          >
            Simple
          </button>
          <button
            onClick={() => loadExample('dramatic')}
            className="px-3 py-1 bg-purple-500 bg-opacity-30 hover:bg-opacity-50 text-white text-sm rounded-md transition"
          >
            Dramatic
          </button>
          <button
            onClick={() => loadExample('animated')}
            className="px-3 py-1 bg-pink-500 bg-opacity-30 hover:bg-opacity-50 text-white text-sm rounded-md transition"
          >
            Animated
          </button>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="p-6">
        {/* Script Editor */}
        <div className="mb-4">
          <label className="block text-white font-medium mb-2">
            Script JSON
          </label>
          <textarea
            value={scriptText}
            onChange={handleScriptChange}
            className="w-full h-96 px-4 py-3 bg-gray-900 bg-opacity-50 text-gray-100 font-mono text-sm rounded-lg border border-gray-700 focus:border-purple-500 focus:ring-2 focus:ring-purple-500 focus:outline-none resize-none"
            placeholder='{\n  "scenes": [\n    {\n      "description": "...",\n      "dialog": "..."\n    }\n  ]\n}'
            spellCheck="false"
          />
          
          {/* Validation Error */}
          {validationError && (
            <div className="mt-2 p-3 bg-red-900 bg-opacity-50 border border-red-500 rounded-lg">
              <p className="text-red-300 text-sm flex items-center">
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {validationError}
              </p>
            </div>
          )}
        </div>

        {/* Script Format Help */}
        <div className="mb-6 p-4 bg-blue-900 bg-opacity-20 border border-blue-500 border-opacity-30 rounded-lg">
          <h3 className="text-white font-medium mb-2 flex items-center">
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Script Format
          </h3>
          <ul className="text-gray-300 text-sm space-y-1 ml-7">
            <li><code className="text-pink-400">mood</code>: upbeat, dramatic, sad, suspenseful, romantic, action</li>
            <li><code className="text-pink-400">scenes</code>: Array of scene objects</li>
            <li><code className="text-pink-400">description</code>: Visual scene description (required)</li>
            <li><code className="text-pink-400">dialog</code>: Spoken text (optional)</li>
            <li><code className="text-pink-400">duration</code>: Scene length in seconds (1-30)</li>
            <li><code className="text-pink-400">style</code>: realistic, animated, cartoon, anime, 3d</li>
            <li><code className="text-pink-400">speaker</code>: narrator, male, female, child, elderly</li>
          </ul>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isValidating}
          className="w-full bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white font-semibold py-4 px-6 rounded-xl shadow-lg transform transition hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
        >
          {isValidating ? (
            <span className="flex items-center justify-center">
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Validating...
            </span>
          ) : (
            <span className="flex items-center justify-center">
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Generate Video
            </span>
          )}
        </button>
      </form>
    </div>
  );
}

export default ScriptInput;