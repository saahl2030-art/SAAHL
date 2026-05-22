import { Search, CreditCard, Home } from "lucide-react";
import { motion, Variants } from "framer-motion";
import { useTranslations } from "next-intl";

const HowItWorks = () => {
  const t = useTranslations("Landing.howItWorks");

  const steps = [
    {
      number: "١",
      icon: Search,
      title: t("steps.1.title"),
      description: t("steps.1.description"),
    },
    {
      number: "٢",
      icon: CreditCard,
      title: t("steps.2.title"),
      description: t("steps.2.description"),
    },
    {
      number: "٣",
      icon: Home,
      title: t("steps.3.title"),
      description: t("steps.3.description"),
    },
  ];

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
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

  const stepVariants: Variants = {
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

  const lineVariants: Variants = {
    hidden: { scaleX: 0 },
    visible: {
      scaleX: 1,
      transition: {
        delay: 0.5,
        duration: 0.8,
        ease: "easeOut" as const,
      },
    },
  };

  return (
    <motion.section
      id="how-it-works"
      className="py-20 px-4"
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-100px" }}
      variants={containerVariants}
    >
      <div className="container max-w-5xl mx-auto">
        {/* Section Header */}
        <motion.div variants={headerVariants} className="text-center mb-16">
          <motion.span
            className="inline-block px-4 py-1.5 rounded-full bg-accent/10 text-accent text-sm font-medium mb-4"
            whileHover={{ scale: 1.05 }}
          >
            {t("badge")}
          </motion.span>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            {t("title")}
          </h2>
          <p className="text-muted-foreground max-w-lg mx-auto">
            {t("description")}
          </p>
        </motion.div>

        {/* Steps */}
        <div className="grid md:grid-cols-3 gap-6 md:gap-8 relative">
          {steps.map((step, index) => (
            <motion.div
              key={step.number}
              custom={index}
              variants={stepVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              whileHover={{
                y: -10,
                scale: 1.03,
                transition: { duration: 0.3 },
              }}
              className="feature-card relative text-center"
            >
              {/* Connector Line (Desktop) */}
              {index < steps.length - 1 && (
                <motion.div
                  variants={lineVariants}
                  className="hidden md:block absolute top-12 right-[60%] w-full h-0.5 bg-gradient-to-l from-primary/30 to-transparent origin-right"
                />
              )}

              {/* Step Number */}
              <motion.div
                className="step-number mx-auto mb-6"
                animate={{
                  boxShadow: [
                    "0 0 0 0 rgba(var(--primary-rgb), 0)",
                    "0 0 0 15px rgba(var(--primary-rgb), 0.1)",
                    "0 0 0 0 rgba(var(--primary-rgb), 0)",
                  ],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  delay: index * 0.3,
                }}
              >
                {step.number}
              </motion.div>

              {/* Icon */}
              <motion.div
                className="icon-container mx-auto mb-4"
                whileHover={{ rotate: 360 }}
                transition={{ duration: 0.5 }}
              >
                <step.icon className="w-6 h-6 text-primary-foreground" />
              </motion.div>

              {/* Content */}
              <h3 className="text-xl font-semibold text-foreground mb-3">
                {step.title}
              </h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                {step.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.section>
  );
};

export default HowItWorks;
