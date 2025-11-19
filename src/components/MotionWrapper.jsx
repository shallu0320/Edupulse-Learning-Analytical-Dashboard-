import React from "react";
import { motion } from "framer-motion";

const container = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { staggerChildren: 0.06, duration: 0.45, ease: "easeOut" } }
};
const item = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" } }
};

export function MotionWrapper({ children, className = "" }) {
  return (
    <motion.div className={className} initial="hidden" animate="visible" variants={container}>
      {React.Children.map(children, child =>
        child ? <motion.div variants={item}>{child}</motion.div> : null
      )}
    </motion.div>
  );
}

export function FadeIn({ children, className = "", delay = 0 }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay }}
    >
      {children}
    </motion.div>
  );
}

export default MotionWrapper;
