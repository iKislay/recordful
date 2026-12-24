export const initializeCanvases = () => {
  const offScreenCanvas = document.createElement("canvas");
  const offScreenCanvasContext = offScreenCanvas.getContext("2d", {
    willReadFrequently: true,
  });

  return {
    offScreenCanvas,
    offScreenCanvasContext,
  };
};

export const setupCanvasContexts = (canvasRef, bottomCanvasRef) => {
  if (!canvasRef.current || !bottomCanvasRef.current) {
    console.error("Canvas references not available");
    return {
      canvasContext: null,
      bottomCanvasContext: null,
    };
  }

  const canvasContext = canvasRef.current.getContext("2d", {
    willReadFrequently: true,
  });

  const bottomCanvasContext = bottomCanvasRef.current.getContext("2d", {
    willReadFrequently: true,
  });

  return {
    canvasContext,
    bottomCanvasContext,
  };
};

export const resizeCanvases = (
  videoWidth,
  videoHeight,
  isBackgroundEffect,
  effectImg,
  canvasRef,
  bottomCanvasRef,
  bottomCanvasContextRef
) => {
  if (!canvasRef.current) return false;

  const windowWidth = window.innerWidth;
  const windowHeight = window.innerHeight;
  const ratio = videoWidth / videoHeight;

  canvasRef.current.width = windowHeight * ratio;
  canvasRef.current.height = windowHeight;

  if (isBackgroundEffect && bottomCanvasRef.current && effectImg) {
    bottomCanvasRef.current.width = windowWidth;
    bottomCanvasRef.current.height = windowHeight;

    if (bottomCanvasContextRef.current && effectImg) {
      bottomCanvasContextRef.current.drawImage(
        effectImg,
        0,
        0,
        effectImg.width,
        effectImg.height,
        0,
        0,
        windowWidth,
        windowHeight
      );
    }
  }

  return true;
};
