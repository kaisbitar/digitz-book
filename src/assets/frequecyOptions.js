import { t } from "@/i18n"
// Categories run right-to-left so verse/word 1 sits on the right
const generateCategories = (length) => {
  return Array.from({ length }, (_, i) => String(length - i))
}

export const getChartOptions = (length) => {
  const categories = generateCategories(length)
  return {
    chart: {
      // The wheel scrolls the page. Zoomed in, nothing would lead out again.
      zoom: { enabled: false },
      selection: { enabled: false },
      fontFamily: "Almarai, sans-serif",
      type: "area",
      offsetY: 20,
      toolbar: {
        show: false,
        offsetY: 2,
      },
    },
    plotOptions: {
      bar: {
        dataLabels: {
          position: "top",
        },
      },
    },
    dataLabels: {
      enabled: true,
      // style: { colors: ['grey'] }
    },
    theme: {
      // mode: "dark",
      monochrome: {
        enabled: true,
        color: "#4c4c4c",
        // A1887F
      },
    },
    stroke: {
      curve: "smooth",
      width: 1.2,
      colors: ["#0000001f"],
    },
    tooltip: {
      enabled: true,
      enabledOnSeries: undefined,
      intersect: false,
      shared: false,
      custom: undefined,
      fillSeriesColor: false,
      theme: false,
      style: {
        fontSize: "0px",
      },
      onDatasetHover: {
        highlightDataSeries: false,
      },
      x: { show: false },
      y: { show: false },
      marker: { show: false },
    },
    markers: {
      size: [0, 0],
      color: "#000",
      hover: {
        size: 9,
        sizeOffset: 3,
        color: "#000",
      },
    },
    xaxis: {
      categories: categories,
      labels: {
        show: false,
      },
      axisTicks: {
        show: false,
        // maxTicksLimit: 200,
        // interval: 5,
      },
      // tickAmount: 20,
      // tickPlacement: "between",
      title: {
        show: true,
        text: t("تواتر الآيات"),
        offsetY: 5,
        style: {
          fontSize: "18px",
          color: "#ccc",
        },
      },
    },
    yaxis: {
      floating: true,
      showAlways: false,
      labels: {
        show: false,
      },
      title: {
        offsetX: -50,
        style: {
          fontSize: "18px",
        },
      },
      min: 0,
      max: undefined,
      axisTicks: {
        show: false,
        maxTicksLimit: 2,
        interval: 2,
      },
      tickAmount: 1,
      tickPlacement: "between",
    },
    colors: ["#000"],
    grid: {
      show: false,
      padding: {
        top: 0,
        right: 30,
        bottom: 0,
        left: 30,
      },
    },
  }
}
export default getChartOptions
