import { CheckCircle2, Shield } from "lucide-react";
import { motion, animate, Variants } from "framer-motion";
import { useState } from "react";
import { useTranslations } from "next-intl";

const AnimatedCounter = ({
  target,
  suffix = "",
  duration = 2,
}: {
  target: number;
  suffix?: string;
  duration?: number;
}) => {
  const [count, setCount] = useState(0);
  const [hasAnimated, setHasAnimated] = useState(false);

  return (
    <motion.span
      onViewportEnter={() => {
        if (!hasAnimated) {
          setHasAnimated(true);
          const controls = animate(0, target, {
            duration,
            onUpdate: (value) => setCount(Math.round(value)),
          });
          return () => controls.stop();
        }
      }}
    >
      {count}
      {suffix}
    </motion.span>
  );
};

const SolutionSection = () => {
  const t = useTranslations("Landing.solution");

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
        delayChildren: 0.2,
      },
    },
  };

  const headerVariants: Variants = {
    hidden: { opacity: 0, y: 40 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.7,
        ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
      },
    },
  };

  const cardVariants: Variants = {
    hidden: { opacity: 0, y: 60, scale: 0.9 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        delay: i * 0.2,
        duration: 0.7,
        ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
      },
    }),
  };

  return (
    <motion.section
      className="py-20 px-4"
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-100px" }}
      variants={containerVariants}
    >
      <div className="container max-w-5xl mx-auto">
        {/* Section Header */}
        <motion.div variants={headerVariants} className="text-center mb-12">
          <motion.span
            className="inline-block px-4 py-1.5 rounded-full bg-accent/10 text-accent text-sm font-medium mb-4"
            whileHover={{ scale: 1.05 }}
            animate={{
              boxShadow: [
                "0 0 0 0 rgba(34, 197, 94, 0)",
                "0 0 0 8px rgba(34, 197, 94, 0.1)",
                "0 0 0 0 rgba(34, 197, 94, 0)",
              ],
            }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            {t("badge")}
          </motion.span>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4 font-arabic">
            {t("title")}
          </h2>
          <p className="text-muted-foreground max-w-3xl mx-auto text-lg leading-relaxed">
            {t("description")}
          </p>
        </motion.div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-2 gap-6 max-w-2xl mx-auto">
          <motion.div
            custom={0}
            variants={cardVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            whileHover={{
              y: -10,
              scale: 1.03,
              transition: { duration: 0.3 },
            }}
            className="elevated-card p-8 text-center relative overflow-hidden"
          >
            {/* Animated gradient background */}
            <motion.div
              className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent"
              animate={{
                opacity: [0.3, 0.6, 0.3],
              }}
              transition={{ duration: 3, repeat: Infinity }}
            />
            <motion.div
              className="icon-container w-16 h-16 mx-auto mb-4 relative z-10"
              animate={{ rotate: [0, 5, -5, 0] }}
              transition={{ duration: 4, repeat: Infinity }}
            >
              <Shield className="w-8 h-8 text-primary-foreground" />
            </motion.div>
            <motion.div className="text-4xl md:text-5xl font-bold text-primary mb-2 font-arabic relative z-10">
              <AnimatedCounter target={100} suffix="%" />
            </motion.div>
            <p className="text-muted-foreground font-medium relative z-10">
              {t("stats.licensed")}
            </p>
          </motion.div>

          <motion.div
            custom={1}
            variants={cardVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            whileHover={{
              y: -10,
              scale: 1.03,
              transition: { duration: 0.3 },
            }}
            className="elevated-card p-8 text-center bg-gradient-to-br from-secondary/5 to-transparent relative overflow-hidden"
          >
            <motion.div
              className="w-16 h-16 rounded-xl bg-secondary flex items-center justify-center mx-auto mb-4 relative z-10"
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <CheckCircle2 className="w-8 h-8 text-secondary-foreground" />
            </motion.div>
            <motion.div className="text-4xl md:text-5xl font-bold text-secondary mb-2 font-arabic relative z-10">
              <AnimatedCounter target={0} />
            </motion.div>
            <p className="text-muted-foreground font-medium relative z-10">
              {t("stats.operational")}
            </p>
          </motion.div>
        </div>
      </div>
    </motion.section>
  );
};

export default SolutionSection;
