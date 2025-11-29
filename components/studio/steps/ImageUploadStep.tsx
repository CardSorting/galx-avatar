'use client';

import React, { useState, useRef, useMemo } from 'react';
import { Button } from '@/components/ui/Button';
import { avatarStyleService, type AvatarStyle } from '@/lib/factories/avatar-style-factory';

interface ImageUploadStepProps {
  onTransform: (imageData: string, stylePrompt: string) => void;
  isTransforming: boolean;
}

export const ImageUploadStep: React.FC<ImageUploadStepProps> = ({ onTransform, isTransforming }) => {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedStyle, setSelectedStyle] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Get styles from factory
  const styles = useMemo(() => avatarStyleService.getAllStyles(), []);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
    if (!validTypes.includes(file.type)) {
      alert('Please select a valid image file (JPEG, PNG, WebP, or GIF)');
      return;
    }

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      alert('Image size must be less than 10MB');
      return;
    }

    // Read file as data URL
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setSelectedImage(dataUrl);
      setPreviewUrl(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
    if (!validTypes.includes(file.type)) {
      alert('Please select a valid image file (JPEG, PNG, WebP, or GIF)');
      return;
    }

    // Validate file size
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      alert('Image size must be less than 10MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setSelectedImage(dataUrl);
      setPreviewUrl(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleTransform = () => {
    if (!selectedImage || !selectedStyle) return;

    const transformationPrompt = avatarStyleService.getTransformationPrompt(selectedStyle);
    if (!transformationPrompt) {
      console.error(`No transformation prompt found for style: ${selectedStyle}`);
      return;
    }

    onTransform(selectedImage, transformationPrompt);
  };

  const handleRemoveImage = () => {
    setSelectedImage(null);
    setPreviewUrl(null);
    setSelectedStyle(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="max-w-2xl mx-auto w-full animate-fade-in">
      <div className="glass rounded-2xl p-8 text-center">
        <div className="mb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-accent to-magenta mx-auto flex items-center justify-center shadow-lg shadow-accent/20 mb-4 text-3xl">
            📤
          </div>
          <h2 className="text-2xl font-display font-bold text-white mb-2">Upload & Transform</h2>
          <p className="text-slate-400">Upload an image and transform it with AI style magic.</p>
        </div>

        <div className="space-y-6 text-left">
          {/* Image Upload Area */}
          {!previewUrl ? (
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              className="border-2 border-dashed border-white/[0.1] rounded-xl p-12 text-center hover:border-accent/50 transition-colors cursor-pointer bg-surface-50/30"
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
                onChange={handleFileSelect}
                className="hidden"
              />
              <div className="flex flex-col items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-accent/20 flex items-center justify-center">
                  <svg className="w-8 h-8 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                </div>
                <div>
                  <p className="text-white font-medium mb-1">Click to upload or drag and drop</p>
                  <p className="text-sm text-slate-400">PNG, JPG, WebP, or GIF (max 10MB)</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="relative">
              <div className="relative rounded-xl overflow-hidden bg-surface-100 aspect-square max-w-md mx-auto">
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="w-full h-full object-contain"
                />
                <button
                  onClick={handleRemoveImage}
                  className="absolute top-2 right-2 bg-red-500/80 hover:bg-red-500 text-white p-2 rounded-lg backdrop-blur-sm transition-colors"
                  title="Remove image"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          )}

          {/* Style Selection */}
          {previewUrl && (
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-3">
                Choose a Style Transformation
              </label>
              <div className="grid grid-cols-2 gap-3">
                {styles.map((style: AvatarStyle) => (
                  <button
                    key={style.id}
                    onClick={() => setSelectedStyle(style.id)}
                    disabled={isTransforming}
                    className={`p-4 rounded-xl border-2 transition-all text-left ${
                      selectedStyle === style.id
                        ? 'border-accent bg-accent/20 shadow-lg shadow-accent/20'
                        : 'border-white/[0.1] bg-surface-100 hover:border-white/[0.2] hover:bg-surface-200'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="text-2xl">{style.icon}</span>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-white font-medium mb-1">{style.name}</h3>
                        <p className="text-xs text-slate-400 line-clamp-2">{style.description}</p>
                      </div>
                      {selectedStyle === style.id && (
                        <div className="w-5 h-5 rounded-full bg-accent flex items-center justify-center flex-shrink-0">
                          <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Transform Button */}
          {previewUrl && selectedStyle && (
            <Button
              onClick={handleTransform}
              disabled={isTransforming || !selectedImage || !selectedStyle}
              isLoading={isTransforming}
              variant="gradient"
              size="lg"
              className="w-full shadow-glow"
            >
              {isTransforming ? 'Transforming...' : 'Transform Avatar'}
            </Button>
          )}

          <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
            <span>Powered by</span>
            <span className="font-mono text-accent">gemini-2.5-flash-image</span>
          </div>
        </div>
      </div>
    </div>
  );
};

