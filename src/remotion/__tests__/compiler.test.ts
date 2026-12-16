import assert from "node:assert/strict";
import { compileCode } from "../compiler";

function runTests() {
  // 1. Named export
  const namedRes = compileCode(`
    import { AbsoluteFill } from "remotion";
    export const MyAnimation = () => {
      return <AbsoluteFill><div>Named</div></AbsoluteFill>;
    };
  `);
  assert.equal(namedRes.error, null, "Named export should compile cleanly");
  assert.equal(typeof namedRes.Component, "function");

  // 2. Default export (separate export default MyAnimation; after definition)
  const defaultRes = compileCode(`
    import React from "react";
    import { AbsoluteFill } from "remotion";
    const MyAnimation: React.FC = () => {
      return <AbsoluteFill><span>Default</span></AbsoluteFill>;
    };
    export default MyAnimation;
  `);
  assert.equal(defaultRes.error, null, "Default export should compile cleanly without extra closing brace");
  assert.equal(typeof defaultRes.Component, "function");

  // 3. Component without an export
  const noExportRes = compileCode(`
    const CustomScene = () => {
      return <div>No Export</div>;
    };
  `);
  assert.equal(noExportRes.error, null, "Component without export should compile cleanly");
  assert.equal(typeof noExportRes.Component, "function");

  // 4. Components with helper functions, sub-components, and nested JSX
  const complexRes = compileCode(`
    import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";

    const formatLabel = (n: number) => "#" + n;

    const Badge: React.FC<{ title: string }> = ({ title }) => (
      <div style={{ padding: 10 }}><span>{title}</span></div>
    );

    const HeroVideo = () => {
      const frame = useCurrentFrame();
      const op = interpolate(frame, [0, 10], [0, 1]);
      return (
        <AbsoluteFill style={{ opacity: op }}>
          <Badge title={formatLabel(1)} />
        </AbsoluteFill>
      );
    };

    export default HeroVideo;
  `);
  assert.equal(complexRes.error, null, "Complex component with helpers and nested JSX should compile cleanly");
  assert.equal(typeof complexRes.Component, "function");

  // 5. Named export list & wrapped module contract
  const exportListRes = compileCode(`
    const DynamicAnimation = () => {
      return <div>Wrapped Contract</div>;
    };
    export { DynamicAnimation };
  `);
  assert.equal(exportListRes.error, null, "Named export list should compile cleanly");
  assert.equal(typeof exportListRes.Component, "function");

  // 6. Duplicate identifier with injected shapes (custom Circle helper)
  const duplicateIdentRes = compileCode(`
    import { AbsoluteFill } from "remotion";
    const Circle: React.FC<{ size: number; color: string }> = ({ size, color }) => (
      <div style={{ width: size, height: size, borderRadius: "50%", backgroundColor: color }} />
    );
    const BadgeAnimation = () => (
      <AbsoluteFill><Circle size={120} color="#FF6B00" /></AbsoluteFill>
    );
    export default BadgeAnimation;
  `);
  assert.equal(duplicateIdentRes.error, null, "Custom Circle helper should not collide with injected @remotion/shapes Circle");
  assert.equal(typeof duplicateIdentRes.Component, "function");

  console.log("ALL_6_COMPILER_REGRESSION_TESTS_PASSED!");
}

runTests();
