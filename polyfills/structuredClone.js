// Polyfill for structuredClone in React Native
// This function is not available in React Native environments

(function() {
  'use strict';

  // Check if structuredClone already exists
  if (typeof global !== 'undefined' && typeof global.structuredClone === 'function') {
    return;
  }

  // Check if we're in a browser environment
  if (typeof window !== 'undefined' && typeof window.structuredClone === 'function') {
    if (typeof global !== 'undefined') {
      global.structuredClone = window.structuredClone;
    }
    return;
  }

  function structuredClone(value, options) {
    // Simple deep clone implementation for React Native
    function deepClone(obj, visited = new WeakMap()) {
      // Handle null and undefined
      if (obj === null || obj === undefined) {
        return obj;
      }

      // Handle primitive types
      if (typeof obj !== 'object' && typeof obj !== 'function') {
        return obj;
      }

      // Handle functions (return as-is since they can't be cloned)
      if (typeof obj === 'function') {
        return obj;
      }

      // Handle circular references
      if (visited.has(obj)) {
        return visited.get(obj);
      }

      // Handle Date
      if (obj instanceof Date) {
        const cloned = new Date(obj.getTime());
        visited.set(obj, cloned);
        return cloned;
      }

      // Handle RegExp
      if (obj instanceof RegExp) {
        const cloned = new RegExp(obj.source, obj.flags);
        visited.set(obj, cloned);
        return cloned;
      }

      // Handle Error objects
      if (obj instanceof Error) {
        const cloned = new Error(obj.message);
        cloned.name = obj.name;
        cloned.stack = obj.stack;
        visited.set(obj, cloned);
        return cloned;
      }

      // Handle Arrays
      if (Array.isArray(obj)) {
        const clonedArray = [];
        visited.set(obj, clonedArray);
        for (let i = 0; i < obj.length; i++) {
          clonedArray[i] = deepClone(obj[i], visited);
        }
        return clonedArray;
      }

      // Handle Map
      if (obj instanceof Map) {
        const clonedMap = new Map();
        visited.set(obj, clonedMap);
        obj.forEach((value, key) => {
          clonedMap.set(deepClone(key, visited), deepClone(value, visited));
        });
        return clonedMap;
      }

      // Handle Set
      if (obj instanceof Set) {
        const clonedSet = new Set();
        visited.set(obj, clonedSet);
        obj.forEach((value) => {
          clonedSet.add(deepClone(value, visited));
        });
        return clonedSet;
      }

      // Handle plain objects
      if (obj.constructor === Object || obj.constructor === undefined || obj.constructor === null) {
        const clonedObj = {};
        visited.set(obj, clonedObj);
        for (const key in obj) {
          if (Object.prototype.hasOwnProperty.call(obj, key)) {
            clonedObj[key] = deepClone(obj[key], visited);
          }
        }
        return clonedObj;
      }

      // For other complex objects, try to clone using JSON (fallback)
      try {
        const jsonString = JSON.stringify(obj);
        const cloned = JSON.parse(jsonString);
        visited.set(obj, cloned);
        return cloned;
      } catch (error) {
        // If JSON serialization fails, return the original object
        console.warn('structuredClone polyfill: Could not clone object, returning original', error);
        return obj;
      }
    }

    try {
      return deepClone(value);
    } catch (error) {
      console.error('structuredClone polyfill error:', error);
      throw error;
    }
  }

  // Install the polyfill
  if (typeof global !== 'undefined') {
    global.structuredClone = structuredClone;
  }

  // Also install on globalThis if available
  if (typeof globalThis !== 'undefined') {
    globalThis.structuredClone = structuredClone;
  }
})();
