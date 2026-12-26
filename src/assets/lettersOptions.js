import { t } from "@/i18n"
export const lettersPercentLabel = (val, opts) => {
  const total = (opts?.w?.globals?.series?.[0] || []).reduce((a, b) => a + b, 0)
  if (!total) return ""
  return `${((val / total) * 100).toFixed(1)}%`
}

// 28 percentages do not fit beside each other on a phone. The bars and the letters
// do; a tap shows the number.
const isNarrow = () => window.innerWidth < 700

export const lettersOptions = () => {
  const narrow = isNarrow()
  return {
    chart: {
      type: "bar",
      offsetY: -10,
      toolbar: {
        show: false,
        offsetY: 20,
      },
    },
    tooltip: {
      followCursor: true,
      shared: true,
      intersect: false,
      custom: ({ series, seriesIndex, dataPointIndex, w }) => {
        const value = series[seriesIndex][dataPointIndex]
        const category = w.globals.labels[dataPointIndex]
        return `
          <div class="custom-tooltip d-flex">
            <div class="text-h2  text-h4 pa-1">${dataPointIndex + 1}</div>
            <div class="text-h2 font-weight-bold  text-sm-h3 text-h4 pa-5">${category} <span class="text-caption">${value} ${t("مرة")}</span></div>
          </div>
        `
      },
    },
    fill: {
      type: "gradient",
      gradient: {
        shade: "light",
        type: "horizontal",
        shadeIntensity: 0.25,
        gradientToColors: undefined,
        inverseColors: true,
        opacityFrom: 0.85,
        opacityTo: 0.6,
        stops: [50, 0, 100],
      },
    },
    zoom: {
      enabled: false,
    },
    plotOptions: {
      bar: {
        dataLabels: {
          position: "top",
        },
      },
    },
    dataLabels: {
      enabled: !narrow,
      offsetY: -25,
      formatter: lettersPercentLabel,
      background: {
        enabled: true,
        foreColor: "#616161",
        color: "#000",
        padding: 3,
        borderRadius: 2,
        borderWidth: 1,
        borderColor: "#616161",
      },
      style: {
        fontSize: "16px",
        fontFamily: "Almarai, sans-serif",
      },
    },
    theme: {
      monochrome: {
        enabled: true,
        color: "#cccccc",
      },
    },
    stroke: {
      curve: "smooth",
      width: 1.2,
      colors: ["#7c7c7c"],
    },
    xaxis: {
      labels: {
        show: true,
        style: {
          fontSize: narrow ? "10px" : "16px",
          fontFamily: "Almarai, sans-serif",
          fontWeight: narrow ? "normal" : "bold",
        },
      },
      axisTicks: {
        show: true,
        maxTicksLimit: 40,
        interval: 30,
      },
      tickAmount: undefined,
      tickPlacement: "between",
      title: {
        show: true,
        text: t("حروف الكتاب"),
        offsetY: 0,
        style: {
          fontSize: "18px",
          fontFamily: "Almarai, sans-serif",
        },
      },
      min: 50,
    },
    yaxis: {
      labels: {
        show: false,
      },
      min: 0,
    },
    grid: {
      show: false,
    },
  }
}
export default lettersOptions
