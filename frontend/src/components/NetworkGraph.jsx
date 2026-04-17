import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { useStore } from '../state/store.js';

// Force-directed graph rendering people, projects, and the links between them.
export default function NetworkGraph() {
  const ref = useRef(null);
  const people = useStore((s) => s.people);
  const projects = useStore((s) => s.projects);
  const connections = useStore((s) => s.connections);
  const select = useStore((s) => s.select);
  const selection = useStore((s) => s.selection);

  useEffect(() => {
    const svg = d3.select(ref.current);
    svg.selectAll('*').remove();

    const container = ref.current.parentElement;
    const width = container.clientWidth;
    const height = container.clientHeight;

    svg.attr('viewBox', [0, 0, width, height]);

    const defs = svg.append('defs');
    const glow = defs.append('filter').attr('id', 'hv-glow').attr('x', '-50%').attr('y', '-50%').attr('width', '200%').attr('height', '200%');
    glow.append('feGaussianBlur').attr('stdDeviation', '3').attr('result', 'b');
    const merge = glow.append('feMerge');
    merge.append('feMergeNode').attr('in', 'b');
    merge.append('feMergeNode').attr('in', 'SourceGraphic');

    const nodes = [
      ...people.map((p) => ({
        id: `person:${p.id}`,
        refId: p.id,
        type: 'person',
        label: p.name,
        data: p,
      })),
      ...projects.map((p) => ({
        id: `project:${p.id}`,
        refId: p.id,
        type: 'project',
        label: p.name,
        data: p,
      })),
    ];

    const byId = new Map(nodes.map((n) => [n.id, n]));

    const links = [];
    for (const c of connections) {
      const a = byId.get(`person:${c.person1Id}`);
      const b = byId.get(`person:${c.person2Id}`);
      if (a && b) links.push({ source: a, target: b, kind: 'connection', meta: c });
    }
    for (const project of projects) {
      for (const pid of project.associatedPeople || []) {
        const a = byId.get(`project:${project.id}`);
        const b = byId.get(`person:${pid}`);
        if (a && b) links.push({ source: a, target: b, kind: 'membership' });
      }
    }

    const simulation = d3
      .forceSimulation(nodes)
      .force(
        'link',
        d3
          .forceLink(links)
          .id((d) => d.id)
          .distance((l) => (l.kind === 'membership' ? 90 : 140))
          .strength((l) => (l.kind === 'membership' ? 0.6 : 0.25))
      )
      .force('charge', d3.forceManyBody().strength(-260))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force(
        'collide',
        d3.forceCollide().radius((d) => (d.type === 'project' ? 36 : 26))
      );

    const zoomG = svg.append('g');
    svg.call(
      d3
        .zoom()
        .scaleExtent([0.3, 4])
        .on('zoom', (event) => zoomG.attr('transform', event.transform))
    );

    const link = zoomG
      .append('g')
      .attr('stroke-linecap', 'round')
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke', (d) => (d.kind === 'membership' ? '#2a2e39' : '#8b3a3a'))
      .attr('stroke-opacity', (d) => (d.kind === 'membership' ? 0.5 : 0.65))
      .attr('stroke-width', (d) =>
        d.kind === 'membership' ? 1 : 1 + (d.meta?.strength || 0.5) * 2
      );

    link.append('title').text((d) =>
      d.kind === 'membership' ? 'Project membership' : d.meta?.reason || 'connection'
    );

    const node = zoomG
      .append('g')
      .selectAll('g.hv-node')
      .data(nodes, (d) => d.id)
      .join('g')
      .attr('class', 'hv-node')
      .style('cursor', 'pointer')
      .on('click', (_event, d) => {
        select({ type: d.type, id: d.refId });
      })
      .call(
        d3
          .drag()
          .on('start', (event, d) => {
            if (!event.active) simulation.alphaTarget(0.3).restart();
            d.fx = d.x;
            d.fy = d.y;
          })
          .on('drag', (event, d) => {
            d.fx = event.x;
            d.fy = event.y;
          })
          .on('end', (event, d) => {
            if (!event.active) simulation.alphaTarget(0);
            d.fx = null;
            d.fy = null;
          })
      );

    node
      .append('circle')
      .attr('r', (d) => (d.type === 'project' ? 26 : 18))
      .attr('fill', (d) => (d.type === 'project' ? '#8b3a3a' : '#1b1f2e'))
      .attr('stroke', (d) => {
        const isSelected =
          selection &&
          selection.type === d.type &&
          selection.id === d.refId;
        if (isSelected) return '#c9a96e';
        return d.type === 'project' ? '#a84545' : '#b88c8c';
      })
      .attr('stroke-width', (d) =>
        selection && selection.type === d.type && selection.id === d.refId ? 3 : 1.5
      )
      .attr('filter', (d) => (d.type === 'project' ? 'url(#hv-glow)' : null));

    node
      .append('text')
      .attr('y', (d) => (d.type === 'project' ? 42 : 32))
      .attr('text-anchor', 'middle')
      .attr('fill', '#d1d4dc')
      .attr('font-size', 11)
      .attr('font-weight', (d) => (d.type === 'project' ? 600 : 400))
      .text((d) => truncate(d.label, 22));

    simulation.on('tick', () => {
      link
        .attr('x1', (d) => d.source.x)
        .attr('y1', (d) => d.source.y)
        .attr('x2', (d) => d.target.x)
        .attr('y2', (d) => d.target.y);
      node.attr('transform', (d) => `translate(${d.x},${d.y})`);
    });

    return () => simulation.stop();
  }, [people, projects, connections, selection, select]);

  return <svg ref={ref} className="w-full h-full" />;
}

function truncate(s, n) {
  return s && s.length > n ? s.slice(0, n - 1) + '…' : s || '';
}
