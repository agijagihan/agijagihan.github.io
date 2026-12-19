// Calculate the visible right edge of the fitted image without cropping or re-encoding it.
const artworkEdgeColumns = (id, thumbnail) =>
  ({13: [2, 1], 18: [3, 1], 19: [1, 1], 36: [1, 1], 37: [2, 1]})[id]?.[thumbnail ? 1 : 0] || 0;

function refreshArtworkEdge(img) {
  const pixels = Number(img.dataset.edgeRight);
  const {naturalWidth, naturalHeight, clientWidth, clientHeight} = img;
  if (!pixels || !naturalWidth || !naturalHeight || !clientWidth || !clientHeight) return;

  const style = getComputedStyle(img);
  const fitX = clientWidth / naturalWidth;
  const fitY = clientHeight / naturalHeight;
  const scale = style.objectFit === 'cover' ? Math.max(fitX, fitY)
    : Math.min(fitX, fitY, style.objectFit === 'scale-down' ? 1 : Infinity);
  const visibleWidth = naturalWidth * scale;
  const position = Number.parseFloat(style.objectPosition) / 100;
  const left = (clientWidth - visibleWidth) * position;
  const right = Math.max(0, clientWidth - left - (naturalWidth - pixels) * scale);

  img.style.clipPath = right > 0 ? 'inset(0 ' + right + 'px 0 0)' : '';
}

document.addEventListener('load', event => {
  if (event.target.matches?.('img[data-edge-right]')) refreshArtworkEdge(event.target);
}, true);
window.addEventListener('resize', () => {
  document.querySelectorAll('img[data-edge-right]').forEach(refreshArtworkEdge);
});

const artworkThumbCropSizes={"45":[129.03225806451613,120.43010752688173],"47":[130.01083423618635,125.24377031419284],"58":[127.64331210191082,152.86624203821657],"61":[119.40298507462687,119.40298507462687],"78":[106.17529880478088,119.5219123505976]};
function artworkThumbCrop(id,x,y) {
 const dimensions=artworkThumbCropSizes[id];
 if(!dimensions)return '';
 const [width,height]=dimensions;
 return 'position:absolute;width:'+width+'%;height:'+height+'%;left:'+((100-width)*x/100)+'%;top:'+((100-height)*y/100)+'%';
}
