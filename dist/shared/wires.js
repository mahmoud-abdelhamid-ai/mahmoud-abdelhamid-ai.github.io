const SVG = 'http://www.w3.org/2000/svg';

export function addWire(svg) {
  const path = document.createElementNS(SVG, 'path');
  svg.append(path);
  return path;
}

function relativeBox(element, origin) {
  const box = element.getBoundingClientRect();
  return {
    left: box.left - origin.left, right: box.right - origin.left,
    top: box.top - origin.top, bottom: box.bottom - origin.top,
    middleX: (box.left + box.right) / 2 - origin.left, middleY: (box.top + box.bottom) / 2 - origin.top,
  };
}

function sidewaysCurve(from, to) {
  const [startX, endX] = from.middleX < to.middleX ? [from.right, to.left] : [from.left, to.right];
  const bend = (startX + endX) / 2;
  return `M${startX} ${from.middleY}C${bend} ${from.middleY} ${bend} ${to.middleY} ${endX} ${to.middleY}`;
}

function verticalCurve(from, to) {
  const [startY, endY] = from.middleY < to.middleY ? [from.bottom, to.top] : [from.top, to.bottom];
  const bend = (startY + endY) / 2;
  return `M${from.middleX} ${startY}C${from.middleX} ${bend} ${to.middleX} ${bend} ${to.middleX} ${endY}`;
}

export function routeWire(path, fromElement, toElement) {
  const origin = path.ownerSVGElement.getBoundingClientRect();
  const from = relativeBox(fromElement, origin);
  const to = relativeBox(toElement, origin);
  const sideBySide = from.right <= to.left || to.right <= from.left;
  path.setAttribute('d', sideBySide ? sidewaysCurve(from, to) : verticalCurve(from, to));
}
